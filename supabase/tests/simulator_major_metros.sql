-- Disposable database only. Cover venue/currency separation and hosted lookup isolation.
begin;
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000061'),
 ('00000000-0000-4000-8000-000000000062');
update public.profiles set name='Synthetic simulator QA',has_onboarded=true
 where id in ('00000000-0000-4000-8000-000000000061','00000000-0000-4000-8000-000000000062');
insert into simulator_private.allowed_actors select id from auth.users
 where id in ('00000000-0000-4000-8000-000000000061','00000000-0000-4000-8000-000000000062');
update simulator_private.settings set enabled=true;
do $$
begin
 if (select count(*) from simulator_private.venues where active)<>56 then raise exception 'unexpected venue count'; end if;
 if (select count(distinct city) from simulator_private.venues where active)<>16 then raise exception 'unexpected metro count'; end if;
 if (select count(*) from simulator_private.venues where active and city='los-angeles' and timezone='America/Los_Angeles')<>5 then raise exception 'LA venues missing'; end if;
 if has_function_privilege('anon','public.list_simulator_sessions_with_price(text)','EXECUTE') or
    has_function_privilege('service_role','public.list_simulator_sessions_with_price(text)','EXECUTE') then raise exception 'unsafe grant'; end if;
 begin
  update simulator_private.venues set timezone='Asia/Hong_Kong' where id='swing-factory-la';
  raise exception 'allowed incorrect timezone';
 exception when check_violation then null;
 end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000061';
do $$
declare sid uuid;
begin
 sid:=public.create_simulator_session_with_price('00000000-0000-4000-8000-000000000067','swing-factory-la',now()+interval '1 day',60,4,'blue-1',10050);
 if not exists(select 1 from public.list_simulator_sessions_with_price(null) where id=sid and is_host and joined and bay_total_minor=10050) then raise exception 'hosted round missing'; end if;
 if not exists(select 1 from public.list_simulator_sessions_with_price('los-angeles') where id=sid and is_host) then raise exception 'LA round missing'; end if;
 if exists(select 1 from public.list_simulator_sessions_with_price('nyc') where id=sid) then raise exception 'round leaks to NYC'; end if;
 if exists(select 1 from public.list_simulator_sessions(null)) then raise exception 'legacy eligibility probe changed'; end if;
end $$;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000062';
do $$
declare sid uuid;
begin
 if exists(select 1 from public.list_simulator_sessions_with_price(null)) then raise exception 'foreign host result'; end if;
 select id into sid from public.list_simulator_sessions_with_price('los-angeles') where venue_id='swing-factory-la' and not is_host;
 if sid is null then raise exception 'LA guest round missing'; end if;
 perform public.join_simulator_session(sid,'green-1');
 if exists(select 1 from public.list_simulator_sessions_with_price(null)) then raise exception 'joined guest sees host projection'; end if;
 if not exists(select 1 from public.list_simulator_sessions_with_price('los-angeles') where id=sid and joined and occupied=2) then raise exception 'join not reflected'; end if;
end $$;
rollback;
