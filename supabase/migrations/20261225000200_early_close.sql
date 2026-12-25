-- Keep the scheduled deadline for reference. The effective deadline remains
-- the single source of truth for both vote_window and result queries.
alter table awards.events add column original_deadline timestamptz;
create or replace function awards.lock_open_event() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.opened_at is not null then raise exception 'Create draft first'; end if;
    new.original_deadline := null;
    return new;
  end if;
  if old.opened_at is not null then
    if old.original_deadline is not null or old.deadline <= clock_timestamp()
       or new.original_deadline is distinct from old.deadline
       or (to_jsonb(new) - 'original_deadline') <> (to_jsonb(old) - 'original_deadline') then
      raise exception 'Event locked';
    end if;
    new.deadline := least(clock_timestamp(),old.deadline);
    return new;
  end if;
  new.original_deadline := null;
  if new.opened_at is not null then
    new.opened_at := clock_timestamp();
    if (select count(*) from awards.participants where event_id=old.id) < 2
       or not exists (select from awards.categories where event_id=old.id) then
      raise exception 'Incomplete event';
    end if;
  end if;
  return new;
end $$;

create index votes_voter on awards.votes(event_id,voter);
create index votes_candidate on awards.votes(event_id,candidate);
