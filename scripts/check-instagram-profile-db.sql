-- Run only in an empty disposable PostgreSQL database; no real accounts.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create schema private;
create table auth.users (id uuid primary key, is_anonymous boolean default false, inactive boolean default false);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
$$;
create function private.social_account_active(p_id uuid) returns boolean language sql stable as $$
 select coalesce((select not inactive from auth.users where id=p_id),false)
$$;
create table public.blocks(blocker_id uuid, blocked_id uuid);
create function private.has_block_between(a uuid,b uuid) returns boolean language sql stable as $$
 select exists (select 1 from public.blocks where (blocker_id=a and blocked_id=b) or (blocker_id=b and blocked_id=a))
$$;
create function private.social_role_visible(uuid,uuid) returns boolean language sql stable as $$select true$$;
create table public.golf_calls (id uuid primary key, status text);
create table public.round_participants (round_id uuid, user_id uuid, participant_status text, primary key (round_id,user_id));
create table public.round_reviews (round_id uuid, reviewer_user_id uuid, reviewed_user_id uuid, showed_up boolean,
 unique(round_id,reviewer_user_id,reviewed_user_id));
create function public.assert_ig(observed boolean, msg text) returns void language plpgsql as $$
begin if observed is not true then raise exception '%',msg; end if; end
$$;
\i :migration
select public.assert_ig(not has_schema_privilege('authenticated','private','USAGE'), 'private schema exposed');
select public.assert_ig(not has_table_privilege('authenticated','private.profile_instagram_links','SELECT'), 'direct reads granted');
select public.assert_ig(not has_table_privilege('authenticated','private.profile_instagram_links','INSERT'), 'direct writes granted');
select public.assert_ig(not has_function_privilege('anon','public.get_played_with_instagram_link(uuid)','EXECUTE'), 'anonymous execute granted');
select public.assert_ig(not has_function_privilege('service_role','public.get_played_with_instagram_link(uuid)','EXECUTE'), 'service execute granted');
\set owner '00000000-0000-0000-0000-000000000001'
\set guest '00000000-0000-0000-0000-000000000002'
\set third '00000000-0000-0000-0000-000000000003'
\set round_id '00000000-0000-0000-0000-000000000004'
insert into auth.users(id) values (:'owner'),(:'guest'),(:'third');
insert into public.golf_calls values (:'round_id','completed');
insert into public.round_participants values (:'round_id',:'owner','joined'),(:'round_id',:'guest','joined');
set role authenticated;
select set_config('request.jwt.claim.sub', :'owner', false);
select public.set_my_instagram_profile_link('jamie.golfs');
select public.assert_ig(public.get_my_instagram_profile_link() = '{"handle":"jamie.golfs","shared":false}'::jsonb,'private default');
do $$ begin
  perform public.set_my_instagram_profile_link('https://untrusted.example', true);
  raise exception 'invalid handle accepted';
exception when check_violation then null; end $$;
select public.set_my_instagram_profile_link('jamie.golfs',true);
select set_config('request.jwt.claim.sub', :'guest',false);
select public.assert_ig(public.get_my_instagram_profile_link() is null,'own settings returned another profile');
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'completed roster alone granted access');
reset role;
-- A review written by the guest cannot grant the guest access.
insert into public.round_reviews values (:'round_id', :'guest', :'owner', true),
 (:'round_id', :'owner', :'guest', false);
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'negative owner attendance review exposed link');
reset role;
update public.round_reviews set showed_up=true where reviewer_user_id=:'owner';
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') = 'jamie.golfs','confirmed golfer could not read handle');
select set_config('request.jwt.claim.sub', :'third', false);
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'outsider read handle');
select set_config('request.jwt.claim.sub', :'guest',false);
reset role;
insert into public.blocks values (:'guest',:'owner');
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'guest block leaked handle');
reset role;
update public.blocks set blocker_id=:'owner',blocked_id=:'guest';
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'owner block leaked handle');
reset role;
delete from public.blocks;
update auth.users set inactive=true where id=:'owner';
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'inactive profile leaked handle');
reset role;
update auth.users set inactive=false where id=:'owner';
update auth.users set is_anonymous=true where id=:'guest';
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'anonymous auth session leaked handle');
reset role;
update auth.users set is_anonymous=false where id=:'guest';
update public.round_participants set participant_status='left' where user_id=:'guest';
set role authenticated;
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'left participant leaked handle');
reset role;
update public.round_participants set participant_status='joined';
set role authenticated;
select set_config('request.jwt.claim.sub', :'owner',false);
select public.set_my_instagram_profile_link('jamie.golfs',false);
select set_config('request.jwt.claim.sub', :'guest',false);
select public.assert_ig(public.get_played_with_instagram_link(:'owner') is null,'opt-out leaked handle');
select set_config('request.jwt.claim.sub', :'owner',false);
select public.set_my_instagram_profile_link(null);
select public.assert_ig(public.get_my_instagram_profile_link() is null,'removal failed');
select 'PASS: optional Instagram database authorization' as result;
