-- Additive; preserve the existing RPCs for unpriced rounds and older clients.
begin;
alter table simulator_private.sessions
 add column bay_total_minor integer,
 add constraint simulator_bay_total_minor_range check (bay_total_minor between 0 and 1000000);

create function public.create_simulator_session_with_price(request_id uuid,venue_id text,starts_at timestamptz,
 duration_minutes integer,capacity integer,recovery_label text,bay_total_minor integer)
 returns uuid language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare actor uuid:=simulator_private.require_actor(); sid uuid; prior_total integer; was_retry boolean;
begin
 if bay_total_minor<0 or bay_total_minor>1000000 then raise exception 'invalid_bay_price'; end if;
 -- Serialize with legacy creates; the existing RPC owns all other validation.
 perform simulator_private.lock_actor(actor);
 select s.bay_total_minor into prior_total
  from simulator_private.requests r join simulator_private.sessions s on s.id=r.session_id
  where r.actor=actor and r.request_id=create_simulator_session_with_price.request_id;
 was_retry:=found;
 sid:=public.create_simulator_session(request_id,venue_id,starts_at,duration_minutes,capacity,recovery_label);
 if was_retry then
  if prior_total is distinct from bay_total_minor then raise exception 'request_payload_changed'; end if;
 else
  update simulator_private.sessions s set bay_total_minor=create_simulator_session_with_price.bay_total_minor
   where s.id=sid and s.host_id=actor;
  if not found then raise exception 'simulator_unavailable'; end if;
 end if;
 return sid;
end $$;

create function public.list_simulator_sessions_with_price(city text)
 returns table(id uuid,venue_id text,starts_at timestamptz,duration_minutes integer,capacity integer,
 occupied integer,joined boolean,is_host boolean,own_recovery_label text,bay_total_minor integer)
 language sql security definer set search_path='' as $$
  select l.*, s.bay_total_minor from public.list_simulator_sessions(city) l
   join simulator_private.sessions s on s.id=l.id order by l.starts_at,l.id;
$$;

revoke all on function public.create_simulator_session_with_price(uuid,text,timestamptz,integer,integer,text,integer),
 public.list_simulator_sessions_with_price(text) from public, anon, service_role, authenticated;
grant execute on function public.create_simulator_session_with_price(uuid,text,timestamptz,integer,integer,text,integer),
 public.list_simulator_sessions_with_price(text) to authenticated;
commit;
