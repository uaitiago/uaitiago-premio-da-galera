-- Recuperação do link do organizador.
create table awards.recovery (
  event_id uuid primary key references awards.events on delete cascade,
  code_hash bytea not null unique check (octet_length(code_hash)=32)
);
alter table awards.recovery enable row level security;
revoke all on awards.recovery from public;

-- Permite trocar SOMENTE o link do organizador numa sala já aberta.
create or replace function awards.lock_open_event() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.opened_at is not null then raise exception 'Create draft first'; end if;
    new.original_deadline := null;
    return new;
  end if;
  if old.opened_at is not null then
    if new.organizer_hash <> old.organizer_hash
       and (to_jsonb(new) - 'organizer_hash') = (to_jsonb(old) - 'organizer_hash') then
      return new;
    end if;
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

create function awards.recovery_action(payload jsonb) returns jsonb
language plpgsql set search_path = pg_catalog as $$
declare
  action text := payload->>'action';
  fresh bytea := decode(payload->>'digest','hex');
  code bytea := decode(payload->>'code','hex');
  target uuid;
  title text;
begin
  if action = 'set' then
    insert into awards.recovery(event_id,code_hash)
      select id,code from awards.events where organizer_hash=fresh;
    return jsonb_build_object('ok',found);
  end if;
  if action = 'list' then
    return jsonb_build_object('events',(select coalesce(jsonb_agg(e),'[]') from (
      select id,name,deadline from awards.events order by deadline desc limit 200) e));
  end if;
  if action = 'recover' then
    select event_id into target from awards.recovery where code_hash=code;
  elsif action = 'reset' then
    target := (payload->>'id')::uuid;
  end if;
  update awards.events set organizer_hash=fresh where id=target returning name into title;
  if not found then return '{"ok":false}'; end if;
  return jsonb_build_object('ok',true,'name',title);
end $$;
revoke all on function awards.recovery_action(jsonb) from public;

create function awards.authorized_recovery(payload jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog as $$
declare
  secret text := current_setting('request.headers',true)::jsonb->>'x-awards-key';
begin
  if secret is null or not exists (
    select from awards.gateway_keys where digest=sha256(convert_to(secret,'UTF8'))
  ) then raise insufficient_privilege; end if;
  return awards.recovery_action(payload);
end $$;
revoke all on function awards.authorized_recovery(jsonb) from public,anon,authenticated;
grant execute on function awards.authorized_recovery(jsonb) to anon;
create function public.awards_recovery(payload jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog
as $$select awards.authorized_recovery(payload)$$;
revoke all on function public.awards_recovery(jsonb) from public,authenticated;
grant execute on function public.awards_recovery(jsonb) to anon;
