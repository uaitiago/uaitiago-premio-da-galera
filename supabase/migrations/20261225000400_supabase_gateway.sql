-- Only the Next.js server has the extra credential. No table grants to API users.
create table awards.gateway_keys (digest bytea primary key check(octet_length(digest)=32));
alter table awards.gateway_keys enable row level security;
create function awards.authorized_action(payload jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog as $$
declare
  secret text := current_setting('request.headers',true)::jsonb->>'x-awards-key';
begin
  if secret is null or not exists (
    select from awards.gateway_keys where digest=sha256(convert_to(secret,'UTF8'))
  ) then raise insufficient_privilege; end if;
  return awards.event_action(payload);
end $$;
revoke all on function awards.authorized_action(jsonb) from public,anon,authenticated;
grant usage on schema awards to anon;
grant execute on function awards.authorized_action(jsonb) to anon;
create function public.awards_event(payload jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog
as $$select awards.authorized_action(payload)$$;
revoke all on function public.awards_event(jsonb) from public,authenticated;
grant execute on function public.awards_event(jsonb) to anon;
