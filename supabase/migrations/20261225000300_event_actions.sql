-- Shared by the local database and the hosted server gateway.
create function awards.event_action(payload jsonb) returns jsonb
language plpgsql set search_path = pg_catalog as $$
declare
  action text := payload->>'action';
  credential bytea := decode(payload->>'digest','hex');
  room awards.events%rowtype;
  viewer smallint;
  finished boolean;
  category uuid := (payload->>'category')::uuid;
  choice smallint := (payload->>'candidate')::smallint;
  totals jsonb := '[]';
begin
  if action = 'create' then
    insert into awards.events(name,mode,deadline,organizer_hash)
      values(payload->>'name',payload->>'mode',(payload->>'deadline')::timestamptz,credential)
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

  select p.slot into viewer from awards.participants p where p.invite_hash=credential;
  select e.* into room from awards.events e where e.opened_at is not null and
    (e.organizer_hash=credential or e.id=(select p.event_id from awards.participants p where p.invite_hash=credential));
  if not found then return '{"status":404,"error":"Convite inválido ou premiação excluída."}'; end if;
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
  if action='vote' then
    if viewer is null or finished then
      return '{"status":403,"error":"Votação indisponível. Atualize para ver os resultados."}';
    end if;
    if choice is null then
      delete from awards.votes where event_id=room.id and category_id=category and voter=viewer;
    else
      insert into awards.votes(event_id,category_id,voter,candidate)
        values(room.id,category,viewer,choice)
        on conflict(event_id,category_id,voter) do update set candidate=excluded.candidate;
    end if;
  end if;
  if finished then
    select coalesce(jsonb_agg(s),'[]') into totals from (
      select category_id,candidate,count(*) as total from awards.votes where event_id=room.id
      group by category_id,candidate order by candidate
    ) s;
  end if;
  return jsonb_build_object(
    'event',jsonb_build_object('id',room.id,'name',room.name,'slot',viewer,'deadline',room.deadline,
      'closed',finished,'early',room.original_deadline is not null),
    'people',(select jsonb_agg(jsonb_build_object('slot',slot,'name',name) order by slot)
      from awards.participants where event_id=room.id),
    'categories',(select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'question',c.question,
        'description',c.description,'candidate',v.candidate) order by c.title)
      from awards.categories c left join awards.votes v on not finished and v.event_id=c.event_id
        and v.category_id=c.id and v.voter=viewer where c.event_id=room.id),
    'counts',totals);
end $$;
revoke all on function awards.event_action(jsonb) from public;
