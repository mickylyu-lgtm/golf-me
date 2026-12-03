-- Local candidate. Do not apply to production without a privacy review and release approval.
begin;
set local lock_timeout = '2s';

-- Use the owner/viewer pair rather than scanning the round review corpus.
create index round_reviews_instagram_attendance_idx
  on public.round_reviews (reviewer_user_id, reviewed_user_id, round_id) where showed_up is true;

create table private.profile_instagram_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null check (
    handle collate "C" ~ '^[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$'
    and right(handle, 1) <> '.' and strpos(handle, '..') = 0
  ),
  share_with_played_with boolean not null default false
);
alter table private.profile_instagram_links enable row level security;
revoke all on private.profile_instagram_links from public, anon, authenticated, service_role;

create function public.get_my_instagram_profile_link()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('handle', link.handle, 'shared', link.share_with_played_with)
  from private.profile_instagram_links link
  where link.user_id = (select auth.uid())
$$;

create function public.set_my_instagram_profile_link(p_handle text, p_shared boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  -- Account holders may remove their own contact information even if suspended.
  if p_handle is null then
    delete from private.profile_instagram_links where user_id = actor;
    return;
  end if;
  if private.social_account_active(actor) is not true
    or not exists (select 1 from auth.users u where u.id = actor and not coalesce(u.is_anonymous, false))
  then raise exception 'Profile unavailable' using errcode = '42501'; end if;
  insert into private.profile_instagram_links(user_id, handle, share_with_played_with)
    values (actor, p_handle, p_shared is true)
    on conflict (user_id) do update set handle = excluded.handle,
      share_with_played_with = excluded.share_with_played_with;
end
$$;

create function public.get_played_with_instagram_link(p_profile_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select link.handle
  from private.profile_instagram_links link
  cross join (select auth.uid() as viewer) identity
  where link.user_id = p_profile_id
    and identity.viewer <> link.user_id
    and link.share_with_played_with
    and private.social_account_active(identity.viewer)
    and private.social_account_active(link.user_id)
    and private.social_role_visible(identity.viewer, link.user_id)
    and private.social_role_visible(link.user_id, identity.viewer)
    and not private.has_block_between(identity.viewer, link.user_id)
    and exists (select 1 from auth.users u where u.id = identity.viewer and not coalesce(u.is_anonymous, false))
    and exists (
      select 1 from public.round_reviews review
      join public.golf_calls call on call.id = review.round_id
      join public.round_participants owner on owner.round_id = call.id and owner.user_id = link.user_id
      join public.round_participants guest on guest.round_id = call.id and guest.user_id = identity.viewer
      where review.reviewer_user_id = link.user_id and review.reviewed_user_id = identity.viewer
        and review.showed_up is true and call.status = 'completed'
        and owner.participant_status = 'joined' and guest.participant_status = 'joined'
    )
$$;

revoke all on function public.get_my_instagram_profile_link(),
  public.set_my_instagram_profile_link(text, boolean), public.get_played_with_instagram_link(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.get_my_instagram_profile_link(),
  public.set_my_instagram_profile_link(text, boolean), public.get_played_with_instagram_link(uuid)
  to authenticated;

commit;
