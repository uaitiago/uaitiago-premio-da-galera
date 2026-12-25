-- Existing rooms keep their original invite hashes. Missing vote means
-- unanswered. A stored row with NULL candidate is an explicit skip.
alter table awards.votes alter column candidate drop not null;
alter table awards.events add column group_hash bytea unique check(octet_length(group_hash)=32);
create table awards.claims (
  event_id uuid not null,
  slot smallint not null,
  access_hash bytea not null unique check (octet_length(access_hash)=32),
  failures int not null default 0,
  retry_after timestamptz,
  primary key(event_id,slot),
  foreign key(event_id,slot) references awards.participants on delete cascade
);
alter table awards.claims enable row level security;
revoke all on awards.claims from public;

-- Shared by the local database and the hosted server gateway.
create or replace function awards.event_action(payload jsonb) returns jsonb
language plpgsql set search_path = pg_catalog as $$
declare
  action text := payload->>'action';
  credential bytea := decode(payload->>'digest','hex');
  room awards.events%rowtype;
  viewer smallint;
  requested smallint := (payload->>'slot')::smallint;
  access_key bytea := decode(payload->>'access','hex');
  claim awards.claims%rowtype;
  is_group boolean := false;
  finished boolean;
  totals jsonb := '[]';
begin
  if action = 'create' then
    insert into awards.events(name,mode,deadline,organizer_hash,group_hash)
      values(payload->>'name',payload->>'mode',(payload->>'deadline')::timestamptz,credential,decode(payload->>'groupHash','hex'))
      returning * into room;
    insert into awards.participants(event_id,slot,name,invite_hash)
      select room.id,i,item->>'name',decode(item->>'digest','hex')
      from jsonb_array_elements(payload->'people') with ordinality as p(item,i);
    insert into awards.categories(event_id,title,question,description)
      select room.id,item->>'title',item->>'question',item->>'description'
      from jsonb_array_elements(payload->'selected') as c(item);
    update awards.events set opened_at=now() where id=room.id;
    return '{"created":true}';
  end if;

  select * into room from awards.events where group_hash=credential;
  is_group := found;
  if is_group then
    if action not in ('join','read','claim') then
      return '{"status":403,"error":"Use o acesso correto para esta ação."}';
    end if;
    if room.deadline<=clock_timestamp() then
      viewer := 0; -- public result only, never an organizer
    elsif action='claim' then
      if access_key is null or not exists(select from awards.participants where event_id=room.id and slot=requested) then
        return '{"status":400,"error":"Escolha seu nome."}';
      end if;
      insert into awards.claims(event_id,slot,access_hash) values(room.id,requested,access_key)
        on conflict(event_id,slot) do nothing;
      select * into strict claim from awards.claims where event_id=room.id and slot=requested for update;
      if claim.retry_after>clock_timestamp() then
        return '{"status":429,"error":"Muitas tentativas. Aguarde 10 minutos."}';
      end if;
      if claim.access_hash<>access_key then
        update awards.claims set failures=(failures+1)%5,
          retry_after=case when failures>=4 then clock_timestamp()+interval '10 minutes' end
          where event_id=room.id and slot=requested;
        return '{"status":403,"error":"Esse nome já tem um PIN. Confira os seis dígitos."}';
      end if;
      update awards.claims set failures=0,retry_after=null where event_id=room.id and slot=requested;
      viewer:=requested;
    else
      return jsonb_build_object('lobby',true,'name',room.name,'people',
        (select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,'taken',a.slot is not null) order by p.slot)
         from awards.participants p left join awards.claims a using(event_id,slot) where p.event_id=room.id));
    end if;
  else
    if action='claim' then return '{"status":403,"error":"Use o link do grupo."}'; end if;
    select * into room from awards.events where organizer_hash=credential;
    if not found then
      select p.slot,p.event_id into viewer,room.id from awards.participants p where p.invite_hash=credential
      union all select a.slot,a.event_id from awards.claims a where a.access_hash=credential;
      select e.* into room from awards.events e where e.id=room.id;
    end if;
  end if;
  if room.opened_at is null then return '{"status":404,"error":"Convite inválido ou premiação excluída."}'; end if;
  if action in ('delete','close') then
    if viewer is not null or room.organizer_hash <> credential then
      return '{"status":403,"error":"Apenas o organizador pode fazer isso."}';
    end if;
    if action='delete' then
      delete from awards.events where id=room.id;
      return '{"deleted":true}';
    end if;
    -- Wait for in-flight votes before taking the closing timestamp.
    select * into strict room from awards.events where id=room.id for update;
    if room.deadline>clock_timestamp() then
      update awards.events set original_deadline=deadline where id=room.id returning * into room;
    end if;
  end if;
  finished := room.deadline<=clock_timestamp();
  if action in ('vote','save') then
    if viewer is null or (finished and (action='vote' or jsonb_array_length(payload->'answers')>0)) then
      return '{"status":403,"error":"Votação encerrada. Recarregue para ver os resultados."}';
    end if;
    insert into awards.votes(event_id,category_id,voter,candidate)
      select room.id,x.category,viewer,x.candidate
      from jsonb_to_recordset(case when action='vote' then jsonb_build_array(payload) else payload->'answers' end)
        as x(category uuid,candidate smallint)
      on conflict(event_id,category_id,voter) do update set candidate=excluded.candidate;
  end if;
  if finished then
    select coalesce(jsonb_agg(s),'[]') into totals from (
      select category_id,candidate,count(*) as total from awards.votes where event_id=room.id and candidate is not null
      group by category_id,candidate order by candidate
    ) s;
  end if;
  return jsonb_build_object(
    'event',jsonb_build_object('id',room.id,'name',room.name,'slot',viewer,'deadline',room.deadline,
      'closed',finished,'early',room.original_deadline is not null),
    'people',(select jsonb_agg(jsonb_build_object('slot',slot,'name',name) order by slot)
      from awards.participants where event_id=room.id),
    'categories',(select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'question',c.question,
        'description',c.description,'candidate',v.candidate,'skipped',v.voter is not null and v.candidate is null) order by c.title)
      from awards.categories c left join awards.votes v on not finished and v.event_id=c.event_id
        and v.category_id=c.id and v.voter=viewer where c.event_id=room.id),
    'counts',totals);
end $$;
revoke all on function awards.event_action(jsonb) from public;
