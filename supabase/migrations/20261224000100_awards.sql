-- Private storage. No client policies or public RPCs until server authorization exists.
create schema awards;
revoke all on schema awards from public;

create table awards.events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  mode text not null check (mode in ('Família','Resenha','Sem Filtro','Retrospectiva 2026','Personalizado')),
  organizer_hash bytea not null unique check (octet_length(organizer_hash)=32),
  opened_at timestamptz,
  deadline timestamptz not null,
  check (opened_at < deadline)
);

create table awards.participants (
  event_id uuid references awards.events on delete cascade,
  slot smallint check (slot between 1 and 50),
  name text not null check (trim(name) <> ''),
  invite_hash bytea not null unique check (octet_length(invite_hash)=32),
  primary key (event_id, slot)
);
create unique index participant_names on awards.participants (event_id,lower(trim(name)));

create table awards.categories (
  event_id uuid references awards.events on delete cascade,
  id uuid default gen_random_uuid(),
  title text not null check (trim(title) <> ''),
  question text not null check (trim(question) <> ''),
  description text not null check (trim(description) <> ''),
  primary key (event_id,id),
  unique (event_id,title)
);

-- A missing row means the voter skipped this category.
create table awards.votes (
  event_id uuid references awards.events on delete cascade,
  category_id uuid,
  voter smallint,
  candidate smallint not null,
  primary key (event_id,category_id,voter),
  foreign key (event_id,category_id) references awards.categories,
  foreign key (event_id,voter) references awards.participants,
  foreign key (event_id,candidate) references awards.participants,
  check (candidate <> voter)
);

alter table awards.events enable row level security;
alter table awards.participants enable row level security;
alter table awards.categories enable row level security;
alter table awards.votes enable row level security;

create function awards.check_window() returns trigger
language plpgsql set search_path = pg_catalog as $$
declare
  event awards.events%rowtype;
begin
  if tg_op = 'UPDATE' and old.event_id <> new.event_id then
    raise exception 'Cannot move rows between events';
  end if;
  select * into event from awards.events
    where id = coalesce(new.event_id,old.event_id) for share;
  if not found then
    if tg_op = 'DELETE' then return old; end if; -- parent cascade
    raise exception 'Unknown event';
  end if;
  if tg_table_name = 'votes' then
    if event.opened_at is null or clock_timestamp() < event.opened_at
       or clock_timestamp() >= event.deadline then
      raise exception 'Voting closed';
    end if;
  elsif event.opened_at is not null then
    raise exception 'Event locked';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger participant_window before insert or update or delete on awards.participants
for each row execute function awards.check_window();
create trigger category_window before insert or update or delete on awards.categories
for each row execute function awards.check_window();
create trigger vote_window before insert or update or delete on awards.votes
for each row execute function awards.check_window();

create function awards.lock_open_event() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.opened_at is not null then raise exception 'Create draft first'; end if;
    return new;
  end if;
  if old.opened_at is not null then raise exception 'Event locked'; end if;
  if new.opened_at is not null then
    new.opened_at := clock_timestamp();
    if (select count(*) from awards.participants where event_id=old.id) < 2
       or not exists (select from awards.categories where event_id=old.id) then
      raise exception 'Incomplete event';
    end if;
  end if;
  return new;
end $$;
create trigger event_window before insert or update on awards.events
for each row execute function awards.lock_open_event();
