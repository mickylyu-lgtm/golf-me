-- No retroactive disclosure: old sessions keep a null vibe and an anonymous host.
begin;
alter table simulator_private.sessions add column vibe text
  check (vibe in ('Casual & Social','Competitive','Beginner-Friendly','Networking','Just Here to Golf'));

create function public.create_simulator_round_v2(request_id uuid,venue_id text,starts_at timestamptz,
 duration_minutes integer,capacity integer,recovery_label text,bay_total_minor integer,round_vibe text)
 returns uuid language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare actor uuid := simulator_private.require_actor(); sid uuid; prior_vibe text; was_retry boolean;
begin
 if round_vibe is null or round_vibe not in ('Casual & Social','Competitive','Beginner-Friendly','Networking','Just Here to Golf')
 then raise exception 'invalid_simulator_vibe'; end if;
 perform simulator_private.lock_actor(actor);
 select s.vibe into prior_vibe from simulator_private.requests r
 join simulator_private.sessions s on s.id=r.session_id
 where r.actor=actor and r.request_id=create_simulator_round_v2.request_id;
 was_retry := found;
 sid := public.create_simulator_session_with_price(request_id,venue_id,starts_at,duration_minutes,
  capacity,recovery_label,bay_total_minor);
 if was_retry then
   if prior_vibe is distinct from round_vibe then raise exception 'request_payload_changed'; end if;
 else
   update simulator_private.sessions s set vibe=round_vibe where s.id=sid and s.host_id=actor;
   if not found then raise exception 'simulator_unavailable'; end if;
 end if;
 return sid;
end $$;

-- Called only for rows authorized by the existing city/global listing in the same statement.
create function simulator_private.round_host_summary(sid uuid) returns jsonb
 language sql stable set search_path='' as $$
  select jsonb_build_object('id',p.id,'name',p.name,'avatar_color',p.avatar_color,
    'avatar_initials',p.avatar_initials,'photo_url',p.photo_url,'handicap',p.handicap)
  from simulator_private.sessions s join public.profiles p on p.id=s.host_id
  where s.id=sid and s.vibe is not null and nullif(btrim(p.name),'') is not null
   and (p.discoverable or p.id=auth.uid())
   and not private.has_block_between(auth.uid(),p.id);
$$;
revoke all on function simulator_private.round_host_summary(uuid) from public,anon,service_role,authenticated;

create function public.list_simulator_rounds_v2(city text)
 returns table(id uuid, venue_id text, starts_at timestamptz, duration_minutes integer,
 capacity integer, occupied integer, joined boolean, is_host boolean,
 own_recovery_label text, bay_total_minor integer, vibe text, host jsonb)
 language sql security definer set search_path='' as $$
  select l.*,s.vibe,simulator_private.round_host_summary(l.id)
  from public.list_simulator_sessions_with_price(city) l
  join simulator_private.sessions s on s.id=l.id
  order by l.starts_at,l.id;
$$;

create function public.list_open_simulator_rounds_v2(after_start timestamptz,after_id uuid)
 returns table(id uuid, venue_id text, starts_at timestamptz, duration_minutes integer,
 capacity integer, occupied integer, joined boolean, is_host boolean,
 own_recovery_label text, bay_total_minor integer, vibe text, host jsonb)
 language sql security definer set search_path='' as $$
  select l.*,s.vibe,simulator_private.round_host_summary(l.id)
  from public.list_open_simulator_rounds(after_start,after_id) l
  join simulator_private.sessions s on s.id=l.id
  order by l.starts_at,l.id;
$$;

revoke all on function public.create_simulator_round_v2(uuid,text,timestamptz,integer,integer,text,integer,text),
 public.list_simulator_rounds_v2(text),public.list_open_simulator_rounds_v2(timestamptz,uuid)
 from public,anon,service_role,authenticated;
grant execute on function public.create_simulator_round_v2(uuid,text,timestamptz,integer,integer,text,integer,text),
 public.list_simulator_rounds_v2(text),public.list_open_simulator_rounds_v2(timestamptz,uuid) to authenticated;
commit;
