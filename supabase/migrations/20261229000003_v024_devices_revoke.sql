-- v0.2.4 follow-up: connected-device revocation RPCs.
-- revoke_my_device / revoke_my_other_devices set user_devices.revoked_at and
-- copy the target auth session into revoked_sessions, so even an unexpired
-- access token is rejected by session_is_usable() RLS checks.
-- Column grants stop clients from clearing revoked_at themselves.
-- user_devices joins the realtime publication for live client ejection.

-- Table-level UPDATE is replaced by column-level UPDATE without revoked_at.
revoke update on public.user_devices from authenticated;
grant update (
  client_device_id, auth_session_id, browser, os, device_kind,
  last_login_at, last_seen_at
) on public.user_devices to authenticated;

-- Own-device policies now also require a usable session.
drop policy if exists user_devices_select_own on public.user_devices;
drop policy if exists user_devices_insert_own on public.user_devices;
drop policy if exists user_devices_update_own on public.user_devices;

create policy user_devices_select_own on public.user_devices
  for select to authenticated
  using (auth.uid() = user_id and public.session_is_usable());

create policy user_devices_insert_own on public.user_devices
  for insert to authenticated
  with check (auth.uid() = user_id and public.session_is_usable());

create policy user_devices_update_own on public.user_devices
  for update to authenticated
  using (auth.uid() = user_id and public.session_is_usable())
  with check (auth.uid() = user_id and public.session_is_usable());

create or replace function public.revoke_my_device(p_device_row_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_session uuid;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  update public.user_devices
    set revoked_at = now()
  where id = p_device_row_id and user_id = auth.uid() and revoked_at is null
  returning auth_session_id into v_session;
  if not found then
    raise exception 'device_not_found';
  end if;
  if v_session is not null then
    insert into public.revoked_sessions (session_id, user_id, device_id, reason)
    values (v_session, auth.uid(), p_device_row_id, 'device')
    on conflict (session_id) do nothing;
  end if;
end $$;

create or replace function public.revoke_my_other_devices()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_current uuid;
begin
  if auth.uid() is null or not public.session_is_usable() then
    raise exception 'session_not_usable';
  end if;
  v_current := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  with revoked as (
    update public.user_devices
      set revoked_at = now()
    where user_id = auth.uid()
      and revoked_at is null
      and (v_current is null or auth_session_id is distinct from v_current)
    returning id, auth_session_id
  )
  insert into public.revoked_sessions (session_id, user_id, device_id, reason)
  select auth_session_id, auth.uid(), id, 'device'
  from revoked
  where auth_session_id is not null
  on conflict (session_id) do nothing;
end $$;

revoke all on function public.revoke_my_device(uuid) from public;
grant execute on function public.revoke_my_device(uuid) to authenticated;
revoke all on function public.revoke_my_other_devices() from public;
grant execute on function public.revoke_my_other_devices() to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.user_devices;
exception when duplicate_object then null; end $$;

alter table public.user_devices replica identity full;
