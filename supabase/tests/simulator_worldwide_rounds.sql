-- Disposable database only.
begin;
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000081'),
 ('00000000-0000-4000-8000-000000000082'),
 ('00000000-0000-4000-8000-000000000083');
update public.profiles set name='Synthetic worldwide QA',has_onboarded=true
 where id in ('00000000-0000-4000-8000-000000000081','00000000-0000-4000-8000-000000000082','00000000-0000-4000-8000-000000000083');
insert into simulator_private.allowed_actors select id from auth.users
 where id in ('00000000-0000-4000-8000-000000000081','00000000-0000-4000-8000-000000000082');
update simulator_private.settings set enabled=true;
do $$ begin
 if has_function_privilege('anon','public.list_open_simulator_rounds(timestamptz,uuid)','EXECUTE') or
    has_function_privilege('service_role','public.list_open_simulator_rounds(timestamptz,uuid)','EXECUTE') then
  raise exception 'unsafe grants';
 end if;
end $$;
set local role authenticated;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000081';
select public.create_simulator_session_with_price('00000000-0000-4000-8000-000000000091','five-iron-grand-central',now()+interval '1 day',60,2,'blue-1',10050);
select public.create_simulator_session_with_price('00000000-0000-4000-8000-000000000092','golfzon-admiralty',now()+interval '1 day',60,4,'blue-2',null);
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000082';
do $$
declare sid uuid; first_id uuid; first_start timestamptz;
begin
 if (select count(*) from public.list_open_simulator_rounds(null,null) where not is_host and not joined and own_recovery_label is null)<>2
 then raise exception 'worldwide sessions or field isolation missing'; end if;
 if (select count(*) from public.list_simulator_sessions_with_price('hk'))<>1 then raise exception 'city feed changed'; end if;
 select id,starts_at into first_id,first_start from public.list_open_simulator_rounds(null,null) order by starts_at,id limit 1;
 if (select count(*) from public.list_open_simulator_rounds(first_start,first_id))<>1 then raise exception 'cursor tie skipped or duplicated a round'; end if;
 select id into strict sid from public.list_open_simulator_rounds(null,null) where bay_total_minor=10050;
 perform public.join_simulator_session(sid,'green-1');
 if not exists(select 1 from public.list_open_simulator_rounds(null,null) where id=sid and occupied=2 and joined and own_recovery_label='green-1')
 then raise exception 'joined round missing after filling'; end if;
 perform public.leave_simulator_session(sid);
end $$;
reset role;
insert into public.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000081','00000000-0000-4000-8000-000000000082');
set local role authenticated;
do $$ begin
 if exists(select 1 from public.list_open_simulator_rounds(null,null)) then raise exception 'block ignored'; end if;
end $$;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000083';
do $$ begin
 begin
  perform public.list_open_simulator_rounds(null,null);
  raise exception 'ineligible viewer admitted';
 exception when raise_exception then
  if sqlerrm <> 'simulator_unavailable' then raise; end if;
 end;
end $$;
rollback;
