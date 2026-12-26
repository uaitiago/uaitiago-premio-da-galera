-- Progresso para o organizador e painel do dono do site.
create or replace function awards.recovery_action(payload jsonb) returns jsonb
language plpgsql set search_path = pg_catalog as $$
declare
  action text := payload->>'action';
  fresh bytea := decode(payload->>'digest','hex');
  code bytea := decode(payload->>'code','hex');
  target uuid := (payload->>'id')::uuid;
  room awards.events%rowtype;
  total_categories int;
begin
  if action = 'set' then
    insert into awards.recovery(event_id,code_hash)
      select id,code from awards.events where organizer_hash=fresh;
    return jsonb_build_object('ok',found);
  end if;

  if action = 'list' then
    return jsonb_build_object('events',(
      select coalesce(jsonb_agg(x order by x.deadline desc),'[]') from (
        select e.id, e.name, e.deadline, e.deadline<=clock_timestamp() as closed,
          (select count(*) from awards.participants p where p.event_id=e.id) as people
        from awards.events e order by e.deadline desc limit 200
      ) x));
  end if;

  if action = 'progress' then
    select * into room from awards.events where organizer_hash=fresh;
    if not found then return '{"ok":false}'; end if;
  elsif action = 'recover' then
    select e.* into room from awards.events e
      join awards.recovery r on r.event_id=e.id where r.code_hash=code;
  else
    select * into room from awards.events where id=target;
  end if;
  if room.id is null then return '{"ok":false}'; end if;
  select count(*) into total_categories from awards.categories where event_id=room.id;

  if action = 'progress' then
    return (
      select jsonb_build_object('ok',true,
        'total',count(*),
        'done',count(*) filter (where v.answered>=total_categories),
        'started',count(*) filter (where v.answered>0 and v.answered<total_categories))
      from awards.participants p
      cross join lateral (select count(*) as answered from awards.votes
        where event_id=p.event_id and voter=p.slot) v
      where p.event_id=room.id);
  end if;

  if action = 'view' then
    return jsonb_build_object('ok',true,'detail',jsonb_build_object(
      'id',room.id,'name',room.name,'deadline',room.deadline,
      'closed',room.deadline<=clock_timestamp(),'categories',total_categories,
      'people',(select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,
          'pin',exists(select from awards.claims a where a.event_id=p.event_id and a.slot=p.slot),
          'answered',(select count(*) from awards.votes v where v.event_id=p.event_id and v.voter=p.slot)
        ) order by p.slot) from awards.participants p where p.event_id=room.id),
      -- Votos só aparecem em total e depois do encerramento, como para o organizador.
      'results',case when room.deadline<=clock_timestamp() then (
        select jsonb_agg(jsonb_build_object('title',c.title,'votes',(
          select coalesce(jsonb_agg(jsonb_build_object('name',s.name,'total',s.total) order by s.total desc),'[]')
          from (select p.name, count(*) as total from awards.votes v
            join awards.participants p on p.event_id=v.event_id and p.slot=v.candidate
            where v.event_id=c.event_id and v.category_id=c.id group by p.slot,p.name) s
        )) order by c.title) from awards.categories c where c.event_id=room.id) end));
  end if;

  if action = 'delete' then
    delete from awards.events where id=room.id;
    return '{"ok":true}';
  end if;
  if action = 'unpin' then
    delete from awards.claims where event_id=room.id and slot=(payload->>'slot')::smallint;
    return jsonb_build_object('ok',found);
  end if;
  if action in ('recover','reset') then
    update awards.events set organizer_hash=fresh where id=room.id;
    return jsonb_build_object('ok',true,'name',room.name);
  end if;
  return '{"ok":false}';
end $$;
