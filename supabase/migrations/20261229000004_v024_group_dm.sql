-- v0.2.4: group DMs (max 10 incl. owner).
-- dm_channels gains kind/name/owner_id; membership lives in dm_group_members.
-- is_dm_participant() now checks membership (1-to-1 channels are backfilled
-- and kept in sync by a trigger). All membership mutations go through
-- SECURITY DEFINER RPCs that lock the channel row, so the 10-member cap and
-- ownership transfer are race-safe.
-- Rollback: drop the RPCs/members table, restore the user_a/user_b policies
-- and is_dm_participant body from 20261229000001_v024_security_core.sql.

alter table public.dm_channels
  add column if not exists kind text not null default 'dm',
  add column if not exists name text,
  add column if not exists owner_id uuid references public.profiles(id) on delete set null;

alter table public.dm_channels alter column user_b drop not null;

alter table public.dm_channels drop constraint if exists dm_channels_check;

do $$ begin
  alter table public.dm_channels
    add constraint dm_channels_kind_check check (kind in ('dm', 'group'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.dm_channels
    add constraint dm_channels_kind_shape_check check (
      (kind = 'group' and owner_id is not null)
      or (kind = 'dm' and user_b is not null and user_a < user_b)
    );
exception when duplicate_object then null; end $$;

alter table public.dm_channels drop constraint if exists dm_channels_user_a_user_b_key;

create unique index if not exists dm_channels_pair_uidx
  on public.dm_channels (user_a, user_b) where kind = 'dm';

create table if not exists public.dm_group_members (
  channel_id uuid not null references public.dm_channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

create index if not exists dm_group_members_user_idx
  on public.dm_group_members (user_id);

alter table public.dm_group_members enable row level security;
alter table public.dm_group_members replica identity full;

-- Members can see membership rows of channels they belong to (incl. co-members).
drop policy if exists dm_group_members_select on public.dm_group_members;
create policy dm_group_members_select on public.dm_group_members
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_dm_participant(channel_id)
  );

-- Backfill memberships for existing 1-to-1 channels.
insert into public.dm_group_members (channel_id, user_id)
select id, user_a from public.dm_channels where kind = 'dm'
on conflict do nothing;
insert into public.dm_group_members (channel_id, user_id)
select id, user_b from public.dm_channels where kind = 'dm' and user_b is not null
on conflict do nothing;

-- Keep memberships in sync for newly created channels.
create or replace function public.sync_dm_channel_members()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'group' then
    insert into public.dm_group_members (channel_id, user_id)
    values (new.id, new.owner_id)
    on conflict do nothing;
  else
    insert into public.dm_group_members (channel_id, user_id)
    values (new.id, new.user_a), (new.id, new.user_b)
    on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists dm_channels_sync_members on public.dm_channels;
create trigger dm_channels_sync_members
  after insert on public.dm_channels
  for each row execute function public.sync_dm_channel_members();

-- Membership is now the single participation predicate.
create or replace function public.is_dm_participant(p_dm_channel_id uuid)
returns boolean
language sql stable security definer
set search_path to 'public'
as $function$
  select auth.uid() is not null and exists (
    select 1 from public.dm_group_members m
    where m.channel_id = p_dm_channel_id and m.user_id = auth.uid()
  );
$function$;

create or replace function public.is_dm_message_participant(p_dm_message_id uuid)
returns boolean
language sql stable security definer
set search_path to 'public'
as $function$
  select auth.uid() is not null and exists (
    select 1 from public.dm_messages dm
    where dm.id = p_dm_message_id
      and public.is_dm_participant(dm.dm_channel_id)
  );
$function$;

revoke all on function public.is_dm_participant(uuid) from public;
grant execute on function public.is_dm_participant(uuid) to authenticated;
revoke all on function public.is_dm_message_participant(uuid) from public;
grant execute on function public.is_dm_message_participant(uuid) to authenticated;

-- dm_channels visibility follows membership; deletion: DM participants for
-- 1-to-1, group owner for groups.
drop policy if exists dm_channels_select_own on public.dm_channels;
create policy dm_channels_select_own on public.dm_channels
  for select to authenticated
  using (public.is_dm_participant(id));

drop policy if exists dm_channels_delete_participant on public.dm_channels;
create policy dm_channels_delete_participant on public.dm_channels
  for delete to authenticated
  using (
    (kind = 'dm' and (user_a = auth.uid() or user_b = auth.uid()))
    or (kind = 'group' and owner_id = auth.uid())
  );

-- Group RPCs ---------------------------------------------------------------

create or replace function public.create_group_dm(p_name text, p_member_ids uuid[])
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_others uuid[];
  v_channel uuid;
begin
  if v_me is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;
  select array_agg(distinct u) into v_others
  from unnest(coalesce(p_member_ids, '{}'::uuid[])) as u
  where u <> v_me;
  if coalesce(array_length(v_others, 1), 0) < 1 or array_length(v_others, 1) > 9 then
    raise exception 'invalid_member_count';
  end if;
  if exists (select 1 from unnest(v_others) as u
             where not exists (select 1 from public.profiles p where p.id = u)) then
    raise exception 'member_not_found';
  end if;
  insert into public.dm_channels (kind, name, owner_id, user_a, user_b)
  values ('group', v_name, v_me, v_me, null)
  returning id into v_channel;
  insert into public.dm_group_members (channel_id, user_id)
  select v_channel, u from unnest(v_others) as u
  on conflict do nothing;
  return v_channel;
end $$;

create or replace function public.add_group_member(p_channel_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_kind text;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  select kind, owner_id into v_kind, v_owner
  from public.dm_channels where id = p_channel_id for update;
  if not found then raise exception 'channel_not_found'; end if;
  if v_kind <> 'group' then raise exception 'not_a_group'; end if;
  if v_owner <> auth.uid() then raise exception 'not_owner'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'member_not_found';
  end if;
  if exists (select 1 from public.dm_group_members
             where channel_id = p_channel_id and user_id = p_user_id) then
    raise exception 'already_member';
  end if;
  if (select count(*) from public.dm_group_members where channel_id = p_channel_id) >= 10 then
    raise exception 'group_full';
  end if;
  insert into public.dm_group_members (channel_id, user_id)
  values (p_channel_id, p_user_id);
end $$;

create or replace function public.remove_group_member(p_channel_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_kind text;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  select kind, owner_id into v_kind, v_owner
  from public.dm_channels where id = p_channel_id for update;
  if not found then raise exception 'channel_not_found'; end if;
  if v_kind <> 'group' then raise exception 'not_a_group'; end if;
  if v_owner <> auth.uid() then raise exception 'not_owner'; end if;
  if p_user_id = v_owner then raise exception 'cannot_remove_owner'; end if;
  delete from public.dm_group_members
  where channel_id = p_channel_id and user_id = p_user_id;
end $$;

create or replace function public.leave_group_dm(p_channel_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_kind text;
  v_remaining integer;
  v_new_owner uuid;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  select kind, owner_id into v_kind, v_owner
  from public.dm_channels where id = p_channel_id for update;
  if not found then raise exception 'channel_not_found'; end if;
  if v_kind <> 'group' then raise exception 'not_a_group'; end if;
  if not exists (select 1 from public.dm_group_members
                 where channel_id = p_channel_id and user_id = auth.uid()) then
    raise exception 'not_member';
  end if;
  delete from public.dm_group_members
  where channel_id = p_channel_id and user_id = auth.uid();
  select count(*) into v_remaining
  from public.dm_group_members where channel_id = p_channel_id;
  if v_remaining = 0 then
    delete from public.dm_channels where id = p_channel_id;
    return;
  end if;
  if v_owner = auth.uid() then
    select user_id into v_new_owner
    from public.dm_group_members
    where channel_id = p_channel_id
    order by random()
    limit 1;
    update public.dm_channels set owner_id = v_new_owner where id = p_channel_id;
  end if;
end $$;

create or replace function public.rename_group_dm(p_channel_id uuid, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_kind text;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;
  select kind, owner_id into v_kind, v_owner
  from public.dm_channels where id = p_channel_id for update;
  if not found then raise exception 'channel_not_found'; end if;
  if v_kind <> 'group' then raise exception 'not_a_group'; end if;
  if v_owner <> auth.uid() then raise exception 'not_owner'; end if;
  update public.dm_channels set name = v_name where id = p_channel_id;
end $$;

create or replace function public.delete_group_dm(p_channel_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_kind text;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  select kind, owner_id into v_kind, v_owner
  from public.dm_channels where id = p_channel_id for update;
  if not found then raise exception 'channel_not_found'; end if;
  if v_kind <> 'group' then raise exception 'not_a_group'; end if;
  if v_owner <> auth.uid() then raise exception 'not_owner'; end if;
  delete from public.dm_channels where id = p_channel_id;
end $$;

revoke all on function public.create_group_dm(text, uuid[]) from public;
grant execute on function public.create_group_dm(text, uuid[]) to authenticated;
revoke all on function public.add_group_member(uuid, uuid) from public;
grant execute on function public.add_group_member(uuid, uuid) to authenticated;
revoke all on function public.remove_group_member(uuid, uuid) from public;
grant execute on function public.remove_group_member(uuid, uuid) to authenticated;
revoke all on function public.leave_group_dm(uuid) from public;
grant execute on function public.leave_group_dm(uuid) to authenticated;
revoke all on function public.rename_group_dm(uuid, text) from public;
grant execute on function public.rename_group_dm(uuid, text) to authenticated;
revoke all on function public.delete_group_dm(uuid) from public;
grant execute on function public.delete_group_dm(uuid) to authenticated;
revoke all on function public.sync_dm_channel_members() from public;

do $$ begin
  alter publication supabase_realtime add table public.dm_group_members;
exception when duplicate_object then null; end $$;
