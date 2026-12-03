-- Disposable database only. Both V2 reads must preserve the existing visibility.
begin;
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000081'),
 ('00000000-0000-4000-8000-000000000082');
update public.profiles set name='Synthetic golfer',has_onboarded=true,handicap=12,discoverable=true
 where id in ('00000000-0000-4000-8000-000000000081','00000000-0000-4000-8000-000000000082');
insert into simulator_private.allowed_actors select id from auth.users;
update simulator_private.settings set enabled=true;
do $$ begin
 if has_function_privilege('anon','public.list_simulator_rounds_v2(text)','EXECUTE')
 or has_function_privilege('service_role','public.list_open_simulator_rounds_v2(timestamptz,uuid)','EXECUTE')
 or has_function_privilege('authenticated','simulator_private.round_host_summary(uuid)','EXECUTE')
 or has_function_privilege('anon','public.create_simulator_round_v2(uuid,text,timestamptz,integer,integer,text,integer,text)','EXECUTE')
 then raise exception 'unsafe grants'; end if;
end $$;
set local role authenticated;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000081';
do $$
declare
 start_at timestamptz := now()+interval '2 days';
 request uuid := '00000000-0000-4000-8000-000000000091';
 sid uuid;
begin
 sid:=public.create_simulator_round_v2(request,'five-iron-grand-central',start_at,60,2,'blue-1',10050,'Competitive');
 if public.create_simulator_round_v2(request,'five-iron-grand-central',start_at,60,2,'blue-1',10050,'Competitive') <> sid
 then raise exception 'same-payload retry wrong'; end if;
 begin
  perform public.create_simulator_round_v2(request,'five-iron-grand-central',start_at,60,2,'blue-1',10050,'Networking');
  raise exception 'changed_vibe_accepted';
 exception when raise_exception then
  if sqlerrm <> 'request_payload_changed' then raise; end if;
 end;
 begin
  perform public.create_simulator_round_v2(request,'five-iron-grand-central',start_at,60,2,'blue-1',10050,'Free text');
  raise exception 'arbitrary_vibe_accepted';
 exception when raise_exception then
  if sqlerrm <> 'invalid_simulator_vibe' then raise; end if;
 end;
 perform public.create_simulator_session_with_price('00000000-0000-4000-8000-000000000092','golfzon-admiralty',start_at,60,3,'blue-2',null);
end $$;
set local request.jwt.claim.sub to '00000000-0000-4000-8000-000000000082';
do $$ begin
 if not exists (select 1 from public.list_simulator_rounds_v2('nyc')
 where vibe='Competitive' and bay_total_minor=10050 and own_recovery_label is null and
  host->>'name'='Synthetic golfer' and host->>'handicap'='12' and
  (select count(*) from jsonb_object_keys(host))=6 and not is_host)
 then raise exception 'city listing missing safe host/vibe'; end if;
 if (select count(*) from public.list_open_simulator_rounds_v2(null,null))<>2
 or not exists(select 1 from public.list_open_simulator_rounds_v2(null,null) where venue_id='golfzon-admiralty' and vibe is null and host is null)
 then raise exception 'global listing or legacy anonymity broken'; end if;
end $$;
reset role;
update public.profiles set discoverable=false where id='00000000-0000-4000-8000-000000000081';
set local role authenticated;
do $$ begin
 if not exists(select 1 from public.list_open_simulator_rounds_v2(null,null) where vibe='Competitive' and host is null)
 then raise exception 'hidden profile not respected'; end if;
end $$;
reset role;
insert into public.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000082','00000000-0000-4000-8000-000000000081');
set local role authenticated;
do $$ begin
 if exists(select 1 from public.list_open_simulator_rounds_v2(null,null))
 or exists(select 1 from public.list_simulator_rounds_v2('nyc'))
 then raise exception 'block not respected'; end if;
end $$;
rollback;
