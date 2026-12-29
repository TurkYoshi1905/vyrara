-- v0.2.4: güvenlik çekirdeği
-- 1) revoked_sessions: ban ve cihaz iptalinde oturumların DB katmanında geçersizleşmesi
--    (access token süresi dolsa bile RLS session_is_usable() üzerinden reddeder).
-- 2) user_devices: bağlı cihaz kayıtları.
-- 3) Platform rütbe hiyerarşisi: kimse kendinden üst/eşit rütbeye işlem yapamaz.
-- 4) reorder_channels: atomik kanal sıralama RPC'si (manage_channels yetkisiyle).
-- 5) Sunucu rol yönetimi: manage_roles sahipleri rol verebilir (pozisyon kuralı trigger'la).
-- Geri alma: bu migration ekleyici niteliktedir; tabloları ve yardımcıları kaldırıp
-- politikaları eski hallerine döndürmek yeterlidir (veri silinmez).

-- ---------------------------------------------------------------------------
-- 1) Oturum iptali ve cihazlar
-- ---------------------------------------------------------------------------

create table if not exists public.revoked_sessions (
  session_id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_id uuid,
  reason text,
  revoked_at timestamptz not null default now()
);
create index if not exists revoked_sessions_user_idx
  on public.revoked_sessions (user_id, revoked_at desc);

alter table public.revoked_sessions enable row level security;
-- Politikası yok: yalnızca SECURITY DEFINER yardımcılar ve service_role erişir.

create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_device_id uuid not null,
  auth_session_id uuid,
  browser text,
  os text,
  device_kind text check (device_kind is null or device_kind in ('desktop', 'mobile', 'tablet')),
  last_login_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, client_device_id)
);
create index if not exists user_devices_user_idx
  on public.user_devices (user_id, last_seen_at desc);

alter table public.user_devices enable row level security;
grant select, insert, update on public.user_devices to authenticated;

drop policy if exists user_devices_select_own on public.user_devices;
create policy user_devices_select_own on public.user_devices
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists user_devices_insert_own on public.user_devices;
create policy user_devices_insert_own on public.user_devices
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists user_devices_update_own on public.user_devices;
create policy user_devices_update_own on public.user_devices
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.current_session_revoked()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.revoked_sessions rs
    where rs.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
  );
$$;

create or replace function public.current_user_banned()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.banned_at is not null
      and (p.ban_until is null or p.ban_until > now())
  );
$$;

create or replace function public.session_is_usable()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and not public.current_session_revoked()
    and not public.current_user_banned();
$$;

revoke all on function public.current_session_revoked() from public;
revoke all on function public.current_user_banned() from public;
revoke all on function public.session_is_usable() from public;
grant execute on function public.current_session_revoked() to authenticated;
grant execute on function public.current_user_banned() to authenticated;
grant execute on function public.session_is_usable() to authenticated;

-- Tüm aktif oturumları iptal listesine ekler (ban + cihaz çıkarma ortak yolu).
create or replace function public.revoke_user_sessions(p_user_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.revoked_sessions (session_id, user_id, reason)
  select s.id, s.user_id, p_reason
  from auth.sessions s
  where s.user_id = p_user_id
  on conflict (session_id) do nothing;
end $$;
revoke all on function public.revoke_user_sessions(uuid, text) from public;

-- ---------------------------------------------------------------------------
-- 2) Politikaların oturum-erisilebilirlik kontrolüyle sertleştirilmesi
--    (mevcut tanımlar korunarak AND session_is_usable() eklenir)
-- ---------------------------------------------------------------------------

-- messages
drop policy if exists messages_select_channel_member on public.messages;
create policy messages_select_channel_member on public.messages
  for select to authenticated
  using (public.is_channel_member(channel_id) and public.session_is_usable());
drop policy if exists messages_insert_own on public.messages;
create policy messages_insert_own on public.messages
  for insert to authenticated
  with check ((author_id = auth.uid()) and public.is_channel_member(channel_id) and public.session_is_usable());
drop policy if exists messages_update_own on public.messages;
create policy messages_update_own on public.messages
  for update to authenticated
  using ((author_id = auth.uid()) and public.is_channel_member(channel_id) and public.session_is_usable())
  with check ((author_id = auth.uid()) and public.is_channel_member(channel_id) and public.session_is_usable());
drop policy if exists messages_delete_own on public.messages;
create policy messages_delete_own on public.messages
  for delete to authenticated
  using ((author_id = auth.uid()) and public.is_channel_member(channel_id) and public.session_is_usable());

-- dm_messages
drop policy if exists dm_messages_select_member on public.dm_messages;
create policy dm_messages_select_member on public.dm_messages
  for select to authenticated
  using (public.is_dm_participant(dm_channel_id) and public.session_is_usable());
drop policy if exists dm_messages_insert_member on public.dm_messages;
create policy dm_messages_insert_member on public.dm_messages
  for insert to authenticated
  with check ((author_id = auth.uid()) and public.is_dm_participant(dm_channel_id) and public.session_is_usable());
drop policy if exists dm_messages_update_own on public.dm_messages;
create policy dm_messages_update_own on public.dm_messages
  for update to authenticated
  using ((author_id = auth.uid()) and public.is_dm_participant(dm_channel_id) and public.session_is_usable())
  with check ((author_id = auth.uid()) and public.is_dm_participant(dm_channel_id) and public.session_is_usable());
drop policy if exists dm_messages_delete_own on public.dm_messages;
create policy dm_messages_delete_own on public.dm_messages
  for delete to authenticated
  using ((author_id = auth.uid()) and public.is_dm_participant(dm_channel_id) and public.session_is_usable());
drop policy if exists dm_messages_delete_participant on public.dm_messages;
create policy dm_messages_delete_participant on public.dm_messages
  for delete to authenticated
  using (
    public.session_is_usable()
    and (
      author_id = auth.uid()
      or exists (
        select 1 from public.dm_channels dc
        where dc.id = dm_messages.dm_channel_id
          and (dc.user_a = auth.uid() or dc.user_b = auth.uid())
      )
    )
  );

-- reactions / dm_reactions
drop policy if exists reactions_select_visible_message on public.reactions;
create policy reactions_select_visible_message on public.reactions
  for select to authenticated
  using (public.can_view_message(message_id) and public.session_is_usable());
drop policy if exists reactions_insert_own on public.reactions;
create policy reactions_insert_own on public.reactions
  for insert to authenticated
  with check ((user_id = auth.uid()) and public.can_view_message(message_id) and public.session_is_usable());
drop policy if exists reactions_delete_own on public.reactions;
create policy reactions_delete_own on public.reactions
  for delete to authenticated
  using ((user_id = auth.uid()) and public.session_is_usable());

drop policy if exists dm_reactions_select_member on public.dm_reactions;
create policy dm_reactions_select_member on public.dm_reactions
  for select to authenticated
  using (public.is_dm_message_participant(dm_message_id) and public.session_is_usable());
drop policy if exists dm_reactions_insert_own on public.dm_reactions;
create policy dm_reactions_insert_own on public.dm_reactions
  for insert to authenticated
  with check ((user_id = auth.uid()) and public.is_dm_message_participant(dm_message_id) and public.session_is_usable());
drop policy if exists dm_reactions_delete_own on public.dm_reactions;
create policy dm_reactions_delete_own on public.dm_reactions
  for delete to authenticated
  using ((user_id = auth.uid()) and public.session_is_usable());

-- message_reports bildirimi yalnızca kullanılabilir oturumla
drop policy if exists message_reports_insert_own on public.message_reports;
create policy message_reports_insert_own on public.message_reports
  for insert to authenticated
  with check ((auth.uid() = reporter_id) and (auth.uid() <> reported_user_id) and public.session_is_usable());

-- presence_sessions yazma + okuma
drop policy if exists presence_sessions_insert_own on public.presence_sessions;
create policy presence_sessions_insert_own on public.presence_sessions
  for insert to authenticated
  with check ((user_id = auth.uid()) and public.session_is_usable());
drop policy if exists presence_sessions_update_own on public.presence_sessions;
create policy presence_sessions_update_own on public.presence_sessions
  for update to authenticated
  using ((user_id = auth.uid()) and public.session_is_usable())
  with check ((user_id = auth.uid()) and public.session_is_usable());
drop policy if exists presence_sessions_delete_own on public.presence_sessions;
create policy presence_sessions_delete_own on public.presence_sessions
  for delete to authenticated
  using ((user_id = auth.uid()) and public.session_is_usable());
drop policy if exists presence_sessions_select_shared on public.presence_sessions;
create policy presence_sessions_select_shared on public.presence_sessions
  for select to authenticated
  using (
    public.session_is_usable()
    and (
      user_id = auth.uid()
      or exists (
        select 1 from public.server_members mine
        join public.server_members theirs
          on theirs.server_id = mine.server_id
        where mine.user_id = auth.uid()
          and theirs.user_id = presence_sessions.user_id
      )
      or exists (
        select 1 from public.friendships f
        where (f.user_a = auth.uid() and f.user_b = presence_sessions.user_id)
           or (f.user_b = auth.uid() and f.user_a = presence_sessions.user_id)
      )
      or exists (
        select 1 from public.dm_channels d
        where (d.user_a = auth.uid() and d.user_b = presence_sessions.user_id)
           or (d.user_b = auth.uid() and d.user_a = presence_sessions.user_id)
      )
      or exists (
        select 1 from public.friend_requests fr
        where (fr.requester_id = auth.uid() and fr.addressee_id = presence_sessions.user_id)
           or (fr.addressee_id = auth.uid() and fr.requester_id = presence_sessions.user_id)
      )
    )
  );

-- storage yazma politikaları (public okuma politikaları bilinçli olarak kalır)
drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects
  for insert to authenticated
  with check ((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (auth.uid())::text) and public.session_is_usable());
drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects
  for update to authenticated
  using ((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (auth.uid())::text) and public.session_is_usable())
  with check ((bucket_id = 'avatars'::text) and ((storage.foldername(name))[1] = (auth.uid())::text) and public.session_is_usable());
drop policy if exists chat_media_auth_insert on storage.objects;
create policy chat_media_auth_insert on storage.objects
  for insert to authenticated
  with check ((bucket_id = 'chat-media'::text) and ((storage.foldername(name))[1] = (auth.uid())::text) and public.session_is_usable());
drop policy if exists server_emojis_manager_insert on storage.objects;
create policy server_emojis_manager_insert on storage.objects
  for insert to authenticated
  with check (
    (bucket_id = 'server-emojis'::text)
    and public.session_is_usable()
    and case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f-]{27}$'::text)
        then public.has_server_permission(((storage.foldername(name))[1])::uuid, 'manage_expressions'::text)
      else false
    end
  );
drop policy if exists server_emojis_manager_delete on storage.objects;
create policy server_emojis_manager_delete on storage.objects
  for delete to authenticated
  using (
    (bucket_id = 'server-emojis'::text)
    and public.session_is_usable()
    and case
      when ((storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f-]{27}$'::text)
        then public.has_server_permission(((storage.foldername(name))[1])::uuid, 'manage_expressions'::text)
      else false
    end
  );

-- ---------------------------------------------------------------------------
-- 3) Platform rütbe hiyerarşisi
-- ---------------------------------------------------------------------------

create or replace function public.platform_rank(p_role text)
returns integer language sql immutable set search_path = public as $$
  select case p_role
    when 'owner' then 3 when 'admin' then 2 when 'moderator' then 1 else 0 end;
$$;
revoke all on function public.platform_rank(text) from public;
grant execute on function public.platform_rank(text) to authenticated;

do $$ begin
  alter table public.message_reports
    add constraint message_reports_category_check
    check (category in ('spam','harassment','hate','violence','sexual','fraud'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles
    add constraint profiles_ban_category_check
    check (ban_category is null or ban_category in ('spam','harassment','hate','violence','sexual','fraud'));
exception when duplicate_object then null; end $$;

create or replace function public.ban_member(
  p_target uuid, p_category text, p_subcategory text, p_reason text, p_days integer
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles%rowtype;
  v_actor_role text;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  select platform_role into v_actor_role from public.profiles where id = auth.uid();
  select * into v_target from public.profiles where id = p_target;
  if not found then raise exception 'target_not_found'; end if;
  if p_target = auth.uid() then raise exception 'cannot_ban_self'; end if;
  if public.platform_rank(v_actor_role) <= public.platform_rank(v_target.platform_role) then
    raise exception 'rank_too_low';
  end if;
  if p_category is null or p_category not in ('spam','harassment','hate','violence','sexual','fraud') then
    raise exception 'invalid_category';
  end if;
  if p_days is not null and (p_days < 1 or p_days > 3650) then
    raise exception 'invalid_duration';
  end if;
  if nullif(btrim(coalesce(p_reason, '')), '') is null then
    raise exception 'reason_required';
  end if;
  update public.profiles set
    banned_at = now(),
    ban_until = case when p_days is null then null else now() + (p_days || ' days')::interval end,
    ban_reason = nullif(btrim(p_reason), ''),
    ban_category = p_category,
    ban_subcategory = p_subcategory,
    banned_by = auth.uid()
  where id = p_target;
  -- Oturumlar DB katmanında anında geçersizleşir (token süresi beklenmez).
  perform public.revoke_user_sessions(p_target, 'ban');
  insert into public.moderation_log (actor_id, target_id, action, category, subcategory, note)
  values (auth.uid(), p_target, 'ban', p_category, p_subcategory, p_reason);
end $$;

create or replace function public.unban_member(p_target uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_target_role text;
  v_actor_role text;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  select platform_role into v_actor_role from public.profiles where id = auth.uid();
  select platform_role into v_target_role from public.profiles where id = p_target;
  if not found then raise exception 'target_not_found'; end if;
  if p_target = auth.uid() then raise exception 'cannot_unban_self'; end if;
  if public.platform_rank(v_actor_role) <= public.platform_rank(v_target_role) then
    raise exception 'rank_too_low';
  end if;
  update public.profiles set
    banned_at = null, ban_until = null, ban_reason = null,
    ban_category = null, ban_subcategory = null, banned_by = null
  where id = p_target;
  insert into public.moderation_log (actor_id, target_id, action)
  values (auth.uid(), p_target, 'unban');
end $$;

create or replace function public.set_platform_role(p_target uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
declare v_current text;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and platform_role = 'owner') then
    raise exception 'owner_required';
  end if;
  if p_target = auth.uid() then raise exception 'cannot_change_self'; end if;
  if p_role not in ('member', 'moderator', 'admin') then raise exception 'invalid_role'; end if;
  select platform_role into v_current from public.profiles where id = p_target;
  if not found then raise exception 'target_not_found'; end if;
  if v_current = 'owner' then raise exception 'cannot_change_owner'; end if;
  update public.profiles set platform_role = p_role where id = p_target;
  insert into public.moderation_log (actor_id, target_id, action, note)
  values (auth.uid(), p_target, 'role_change', p_role);
end $$;

create or replace function public.set_report_status(
  p_report_id uuid, p_status text, p_note text
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_report public.message_reports%rowtype;
  v_actor_role text;
  v_target_role text;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  if p_status not in ('approved', 'rejected') then raise exception 'invalid_status'; end if;
  select platform_role into v_actor_role from public.profiles where id = auth.uid();
  select * into v_report from public.message_reports where id = p_report_id;
  if not found then raise exception 'report_not_found'; end if;
  select platform_role into v_target_role from public.profiles where id = v_report.reported_user_id;
  if public.platform_rank(v_actor_role) <= public.platform_rank(coalesce(v_target_role, 'member')) then
    raise exception 'rank_too_low';
  end if;
  update public.message_reports set
    status = p_status, reviewed_by = auth.uid(),
    review_note = nullif(btrim(p_note), ''), reviewed_at = now()
  where id = p_report_id;
  insert into public.moderation_log (actor_id, target_id, action, category, subcategory, note, report_id)
  values (auth.uid(), v_report.reported_user_id,
    case p_status when 'approved' then 'report_approved' else 'report_rejected' end,
    v_report.category, v_report.subcategory, p_note, p_report_id);
end $$;

create or replace function public.moderator_delete_reported_message(p_report_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_report public.message_reports%rowtype;
  v_actor_role text;
  v_target_role text;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  select platform_role into v_actor_role from public.profiles where id = auth.uid();
  select * into v_report from public.message_reports where id = p_report_id;
  if not found then raise exception 'report_not_found'; end if;
  select platform_role into v_target_role from public.profiles where id = v_report.reported_user_id;
  if public.platform_rank(v_actor_role) <= public.platform_rank(coalesce(v_target_role, 'member')) then
    raise exception 'rank_too_low';
  end if;
  if v_report.server_id is not null then
    delete from public.messages where id = v_report.message_id;
  else
    delete from public.dm_messages where id = v_report.message_id;
  end if;
  insert into public.moderation_log (actor_id, target_id, action, report_id)
  values (auth.uid(), v_report.reported_user_id, 'message_deleted', p_report_id);
end $$;

-- Moderatör RPC'leri: PUBLIC execute kaldırılır, yalnızca authenticated.
revoke all on function public.ban_member(uuid, text, text, text, integer) from public;
revoke all on function public.unban_member(uuid) from public;
revoke all on function public.set_platform_role(uuid, text) from public;
revoke all on function public.set_report_status(uuid, text, text) from public;
revoke all on function public.moderator_delete_reported_message(uuid) from public;
revoke all on function public.search_platform_members(text) from public;
grant execute on function public.ban_member(uuid, text, text, text, integer) to authenticated;
grant execute on function public.unban_member(uuid) to authenticated;
grant execute on function public.set_platform_role(uuid, text) to authenticated;
grant execute on function public.set_report_status(uuid, text, text) to authenticated;
grant execute on function public.moderator_delete_reported_message(uuid) to authenticated;
grant execute on function public.search_platform_members(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4) Moderatör paneli RPC'leri (sayfalı)
-- ---------------------------------------------------------------------------

create or replace function public.search_platform_members_page(
  p_query text, p_limit integer default 25, p_offset integer default 0
) returns table (
  id uuid, display_name text, username text, avatar_url text,
  platform_role text, banned_at timestamptz, ban_until timestamptz,
  created_at timestamptz, pending_reports bigint, total_count bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  return query
    select p.id, p.display_name, p.username, p.avatar_url, p.platform_role,
      p.banned_at, p.ban_until, p.created_at,
      (select count(*) from public.message_reports r
        where r.reported_user_id = p.id and r.status = 'pending')::bigint,
      (select count(*) from public.profiles p2
        where p_query is null or btrim(p_query) = ''
          or p2.display_name ilike '%' || btrim(p_query) || '%'
          or p2.username ilike '%' || btrim(p_query) || '%')::bigint
    from public.profiles p
    where p_query is null or btrim(p_query) = ''
      or p.display_name ilike '%' || btrim(p_query) || '%'
      or p.username ilike '%' || btrim(p_query) || '%'
    order by p.created_at desc
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    offset greatest(0, coalesce(p_offset, 0));
end $$;

create or replace function public.list_message_reports(
  p_status text default null, p_category text default null,
  p_limit integer default 25, p_offset integer default 0
) returns table (
  id uuid, reporter_id uuid, reporter_name text, reporter_username text,
  reported_user_id uuid, reported_name text, reported_username text, reported_avatar text,
  server_id uuid, channel_id uuid, dm_channel_id uuid, message_id uuid,
  message_excerpt text, category text, subcategory text, reason text,
  status text, reviewed_by uuid, review_note text, created_at timestamptz,
  reviewed_at timestamptz, total_count bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  return query
    select r.id, r.reporter_id, rp.display_name, rp.username,
      r.reported_user_id, tp.display_name, tp.username, tp.avatar_url,
      r.server_id, r.channel_id, r.dm_channel_id, r.message_id,
      r.message_excerpt, r.category, r.subcategory, r.reason,
      r.status, r.reviewed_by, r.review_note, r.created_at, r.reviewed_at,
      (select count(*) from public.message_reports r2
        where (p_status is null or r2.status = p_status)
          and (p_category is null or r2.category = p_category))::bigint
    from public.message_reports r
    join public.profiles rp on rp.id = r.reporter_id
    join public.profiles tp on tp.id = r.reported_user_id
    where (p_status is null or r.status = p_status)
      and (p_category is null or r.category = p_category)
    order by r.created_at desc
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    offset greatest(0, coalesce(p_offset, 0));
end $$;

create or replace function public.list_moderation_log(
  p_limit integer default 50, p_offset integer default 0
) returns table (
  id uuid, actor_id uuid, actor_name text, actor_username text,
  target_id uuid, target_name text, target_username text,
  action text, category text, subcategory text, note text,
  report_id uuid, created_at timestamptz, total_count bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  return query
    select l.id, l.actor_id, ap.display_name, ap.username,
      l.target_id, tp.display_name, tp.username,
      l.action, l.category, l.subcategory, l.note, l.report_id, l.created_at,
      (select count(*) from public.moderation_log)::bigint
    from public.moderation_log l
    join public.profiles ap on ap.id = l.actor_id
    left join public.profiles tp on tp.id = l.target_id
    order by l.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 200))
    offset greatest(0, coalesce(p_offset, 0));
end $$;

create or replace function public.get_moderation_overview()
returns table (
  pending_reports bigint, reports_24h bigint, bans_24h bigint, actions_24h bigint,
  total_members bigint, banned_now bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  return query select
    (select count(*) from public.message_reports where status = 'pending'),
    (select count(*) from public.message_reports where created_at > now() - interval '24 hours'),
    (select count(*) from public.moderation_log where action = 'ban' and created_at > now() - interval '24 hours'),
    (select count(*) from public.moderation_log where created_at > now() - interval '24 hours'),
    (select count(*) from public.profiles),
    (select count(*) from public.profiles where banned_at is not null and (ban_until is null or ban_until > now()));
end $$;

revoke all on function public.search_platform_members_page(text, integer, integer) from public;
revoke all on function public.list_message_reports(text, text, integer, integer) from public;
revoke all on function public.list_moderation_log(integer, integer) from public;
revoke all on function public.get_moderation_overview() from public;
grant execute on function public.search_platform_members_page(text, integer, integer) to authenticated;
grant execute on function public.list_message_reports(text, text, integer, integer) to authenticated;
grant execute on function public.list_moderation_log(integer, integer) to authenticated;
grant execute on function public.get_moderation_overview() to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Sunucu rol yönetimi: DEFINER yardımcı + pozisyon kuralı trigger'ı
-- ---------------------------------------------------------------------------

create or replace function public.has_server_permission_definer(p_server_id uuid, p_permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.servers s
      where s.id = p_server_id and s.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.server_members sm
      where sm.server_id = p_server_id
        and sm.user_id = auth.uid()
        and (
          sm.role in ('owner', 'admin')
          or exists (
            select 1
            from public.server_member_roles smr
            join public.server_roles sr on sr.id = smr.role_id
            where smr.server_id = p_server_id
              and smr.user_id = auth.uid()
              and (sr.permissions @> array[p_permission] or sr.permissions @> array['administrator'])
          )
        )
    )
  );
$$;
revoke all on function public.has_server_permission_definer(uuid, text) from public;
grant execute on function public.has_server_permission_definer(uuid, text) to authenticated;

create or replace function public.can_manage_server_roles(p_server_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_server_permission_definer(p_server_id, 'manage_roles');
$$;
revoke all on function public.can_manage_server_roles(uuid) from public;
grant execute on function public.can_manage_server_roles(uuid) to authenticated;

drop policy if exists server_roles_manage_admin on public.server_roles;
create policy server_roles_manage_admin on public.server_roles
  for all to authenticated
  using (public.can_manage_server_roles(server_id))
  with check (public.can_manage_server_roles(server_id));

drop policy if exists server_member_roles_manage_admin on public.server_member_roles;
create policy server_member_roles_manage_admin on public.server_member_roles
  for all to authenticated
  using (public.can_manage_server_roles(server_id))
  with check (public.can_manage_server_roles(server_id));

-- Pozisyon kuralı: aktör, kendi en yüksek rol pozisyonunun üstündeki rolü veremez;
-- kendini daha önce sahip olmadığı bir role atayamaz. Sunucu sahibi ve base adminler muaf.
create or replace function public.check_role_assignment_position()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_is_server_owner boolean;
  v_is_base_admin boolean;
  v_actor_max integer;
  v_role_position integer;
  v_already_has boolean;
begin
  select exists (select 1 from public.servers s where s.id = NEW.server_id and s.owner_id = auth.uid())
    into v_is_server_owner;
  if v_is_server_owner then return NEW; end if;

  select exists (
    select 1 from public.server_members sm
    where sm.server_id = NEW.server_id and sm.user_id = auth.uid() and sm.role in ('owner', 'admin')
  ) into v_is_base_admin;
  if v_is_base_admin then return NEW; end if;

  select position into v_role_position from public.server_roles where id = NEW.role_id;
  if v_role_position is null then raise exception 'role_not_found'; end if;

  select coalesce(max(sr.position), -1) into v_actor_max
  from public.server_member_roles smr
  join public.server_roles sr on sr.id = smr.role_id
  where smr.server_id = NEW.server_id and smr.user_id = auth.uid();

  if v_role_position > v_actor_max then
    raise exception 'role_position_too_high';
  end if;

  if NEW.user_id = auth.uid() then
    select exists (
      select 1 from public.server_member_roles smr
      where smr.server_id = NEW.server_id and smr.user_id = NEW.user_id and smr.role_id = NEW.role_id
    ) into v_already_has;
    if not v_already_has then
      raise exception 'cannot_assign_role_to_self';
    end if;
  end if;
  return NEW;
end $$;
revoke all on function public.check_role_assignment_position() from public;

drop trigger if exists server_member_roles_position_guard on public.server_member_roles;
create trigger server_member_roles_position_guard
  before insert or update on public.server_member_roles
  for each row execute function public.check_role_assignment_position();

-- server_members: base adminler de düzenleyebilsin ama sunucu sahibine dokunamaz,
-- kendini 'owner' rolüne yükseltemez (sunucu sahibi hariç).
create or replace function public.can_manage_member(
  p_server_id uuid, p_target_user uuid, p_new_role text default null
) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.servers s where s.id = p_server_id and s.owner_id = auth.uid())
    or (
      exists (
        select 1 from public.server_members sm
        where sm.server_id = p_server_id and sm.user_id = auth.uid() and sm.role in ('owner', 'admin')
      )
      and not exists (
        select 1 from public.servers s where s.id = p_server_id and s.owner_id = p_target_user
      )
      and coalesce(p_new_role, 'member') <> 'owner'
    );
$$;
revoke all on function public.can_manage_member(uuid, uuid, text) from public;
grant execute on function public.can_manage_member(uuid, uuid, text) to authenticated;

drop policy if exists server_members_update_owner on public.server_members;
create policy server_members_update_owner on public.server_members
  for update to authenticated
  using (public.can_manage_member(server_id, user_id))
  with check (public.can_manage_member(server_id, user_id, role));
drop policy if exists server_members_delete_by_owner on public.server_members;
create policy server_members_delete_by_owner on public.server_members
  for delete to authenticated
  using (public.can_manage_member(server_id, user_id));

-- ---------------------------------------------------------------------------
-- 6) reorder_channels: atomik kanal sıralama
-- ---------------------------------------------------------------------------

create or replace function public.reorder_channels(p_updates jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_server_id uuid;
  v_channel_server uuid;
  v_channel_id uuid;
  v_category_id uuid;
  v_position int;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if p_updates is null or jsonb_typeof(p_updates) <> 'array' or jsonb_array_length(p_updates) = 0 then
    raise exception 'invalid_updates';
  end if;

  select server_id into v_server_id
  from public.channels
  where id = nullif(p_updates -> 0 ->> 'id', '')::uuid;
  if v_server_id is null then raise exception 'channel_not_found'; end if;

  if not public.has_server_permission_definer(v_server_id, 'manage_channels') then
    raise exception 'manage_channels_required';
  end if;

  for v_item in select * from jsonb_array_elements(p_updates) loop
    v_channel_id := nullif(v_item ->> 'id', '')::uuid;
    v_category_id := nullif(v_item ->> 'category_id', '')::uuid;
    v_position := nullif(v_item ->> 'position', '')::int;
    if v_channel_id is null or v_position is null or v_position < 0 then
      raise exception 'invalid_update_item';
    end if;
    select server_id into v_channel_server from public.channels where id = v_channel_id;
    if v_channel_server is null or v_channel_server <> v_server_id then
      raise exception 'channel_server_mismatch';
    end if;
    if v_category_id is not null and not exists (
      select 1 from public.channel_categories cc
      where cc.id = v_category_id and cc.server_id = v_server_id
    ) then
      raise exception 'category_server_mismatch';
    end if;
    update public.channels
    set position = v_position, category_id = v_category_id
    where id = v_channel_id;
  end loop;
end $$;
revoke all on function public.reorder_channels(jsonb) from public;
grant execute on function public.reorder_channels(jsonb) to authenticated;
