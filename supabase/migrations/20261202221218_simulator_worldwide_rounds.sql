-- Add worldwide discovery without changing city listings, join rules, or grants.
begin;
create function public.list_open_simulator_rounds(after_start timestamptz, after_id uuid)
 returns table(id uuid, venue_id text, starts_at timestamptz, duration_minutes integer,
 capacity integer, occupied integer, joined boolean, is_host boolean,
 own_recovery_label text, bay_total_minor integer)
 language plpgsql security definer set search_path='' as $$
declare actor uuid := simulator_private.require_actor();
begin
 if (after_start is null) <> (after_id is null) then raise exception 'invalid_simulator_cursor'; end if;
 return query
 select s.id, s.venue_id, s.starts_at, s.duration_minutes, s.capacity,
        party.occupied, own.user_id is not null, s.host_id=actor,
        own.recovery_label, s.bay_total_minor
 from simulator_private.sessions s
 left join simulator_private.participants own on own.session_id=s.id and own.user_id=actor
 cross join lateral (
   select count(*)::integer as occupied from simulator_private.participants p where p.session_id=s.id
 ) party
 where s.status='open'
  and s.starts_at>statement_timestamp()
  and s.starts_at<=statement_timestamp()+interval '180 days'
  and (after_start is null or (s.starts_at,s.id)>(after_start,after_id))
  and simulator_private.eligible(s.id,actor) is true
  and (own.user_id is not null or party.occupied<s.capacity)
 order by s.starts_at,s.id limit 100;
end $$;
revoke all on function public.list_open_simulator_rounds(timestamptz,uuid) from public,anon,service_role,authenticated;
grant execute on function public.list_open_simulator_rounds(timestamptz,uuid) to authenticated;
commit;
