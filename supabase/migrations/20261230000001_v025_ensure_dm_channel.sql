-- v0.2.5 fix: DM channel creation kept failing with 42501
-- (new row violates row-level security policy for table "dm_channels")
-- whenever a 1-to-1 channel was opened for a pair whose insert-time
-- friendships EXISTS check did not pass (e.g. friends added before the
-- policy existed, or DM opened from a member list).
-- ensure_dm_channel() is a SECURITY DEFINER RPC that verifies the
-- friendship server-side, then returns the existing channel or creates
-- it race-safely on the partial unique index (dm_channels_pair_uidx).
-- Non-friends get a clean 'not_friends' exception instead of raw 42501.
-- Rollback: revoke + drop function ensure_dm_channel(uuid); clients fall
-- back to direct insert under dm_channels_insert_own policy (unchanged).

create or replace function public.ensure_dm_channel(p_other_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_channel uuid;
begin
  if v_me is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  if p_other_id is null or p_other_id = v_me then
    raise exception 'invalid_other_user';
  end if;
  if not exists (select 1 from public.profiles where id = p_other_id) then
    raise exception 'user_not_found';
  end if;
  if not exists (
    select 1 from public.friendships f
    where (f.user_a = v_me and f.user_b = p_other_id)
       or (f.user_a = p_other_id and f.user_b = v_me)
  ) then
    raise exception 'not_friends';
  end if;

  if v_me < p_other_id then
    v_a := v_me; v_b := p_other_id;
  else
    v_a := p_other_id; v_b := v_me;
  end if;

  select id into v_channel
  from public.dm_channels
  where kind = 'dm' and user_a = v_a and user_b = v_b;

  if v_channel is null then
    insert into public.dm_channels (kind, user_a, user_b)
    values ('dm', v_a, v_b)
    on conflict (user_a, user_b) where kind = 'dm' do nothing
    returning id into v_channel;
  end if;

  if v_channel is null then
    select id into v_channel
    from public.dm_channels
    where kind = 'dm' and user_a = v_a and user_b = v_b;
  end if;

  return v_channel;
end $$;

revoke all on function public.ensure_dm_channel(uuid) from public;
grant execute on function public.ensure_dm_channel(uuid) to authenticated;
