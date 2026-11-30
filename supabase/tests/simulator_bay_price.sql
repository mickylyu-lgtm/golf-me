-- Run only in the disposable simulator QA database, after all simulator migrations.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000021'),('00000000-0000-4000-8000-000000000022');
update public.profiles set name='Synthetic simulator QA',has_onboarded=true
 where id in ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000022');
update simulator_private.settings set enabled=true,enroll_all_active=true;
do $test$ begin
 if has_function_privilege('anon','public.list_simulator_sessions_with_price(text)','execute') or
    has_function_privilege('anon','public.create_simulator_session_with_price(uuid,text,timestamp with time zone,integer,integer,text,integer)','execute') then
  raise exception 'Anonymous role gained RPC access';
 end if;
end $test$;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000021';
do $test$
declare req uuid:='00000000-0000-4000-8000-000000000031'; starts timestamptz:=now()+interval '1 day'; sid uuid;
begin
 sid:=public.create_simulator_session_with_price(req,'flatiron',starts,60,4,'blue-1',12000);
 if public.create_simulator_session_with_price(req,'flatiron',starts,60,4,'blue-1',12000) is distinct from sid then raise exception 'Same request did not replay'; end if;
 begin
  perform public.create_simulator_session_with_price(req,'flatiron',starts,60,4,'blue-1',null);
  raise exception 'Expected changed price rejection';
 exception when raise_exception then if sqlerrm<>'request_payload_changed' then raise; end if;
 end;
 begin
  perform public.create_simulator_session_with_price(gen_random_uuid(),'flatiron',starts,60,4,'blue-2',-1);
  raise exception 'Expected invalid price rejection';
 exception when raise_exception then if sqlerrm<>'invalid_bay_price' then raise; end if;
 end;
 perform public.create_simulator_session(gen_random_uuid(),'flatiron',starts,60,4,'blue-2');
 perform public.create_simulator_session_with_price(gen_random_uuid(),'flatiron',starts,60,4,'blue-3',0);
 perform public.create_simulator_session_with_price(gen_random_uuid(),'flatiron',starts,60,4,'blue-4',null);
 if (select count(*) from public.list_simulator_sessions('nyc'))<>4 then raise exception 'Legacy list broke'; end if;
end $test$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000022';
do $test$
declare sid uuid;
begin
 select id into strict sid from public.list_simulator_sessions_with_price('nyc') where bay_total_minor=12000 and is_host is false;
 if (select count(*) from public.list_simulator_sessions_with_price('nyc') where bay_total_minor is null)<>2 then raise exception 'Unpriced legacy/new rows missing'; end if;
 if (select count(*) from public.list_simulator_sessions_with_price('nyc') where bay_total_minor=0)<>1 then raise exception 'Explicit zero not preserved'; end if;
 if exists(select 1 from public.list_simulator_sessions_with_price('hk') where id=sid) then raise exception 'Wrong city returned a price'; end if;
 perform public.join_simulator_session(sid,'gold-1');
 if not exists(select 1 from public.list_simulator_sessions_with_price('nyc') where id=sid and joined and bay_total_minor=12000) then raise exception 'Price lost on join'; end if;
end $test$;
reset role;
insert into public.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000022');
set local role authenticated;
do $test$ begin
 if exists(select 1 from public.list_simulator_sessions_with_price('nyc')) then raise exception 'Blocked rounds not filtered'; end if;
end $test$;
rollback;
