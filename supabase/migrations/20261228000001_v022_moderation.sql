-- v0.2.2: platform moderasyonu — roller, mesaj bildirimleri, ban sistemi.
-- profiles.platform_role: member | moderator | admin | owner

alter table public.profiles
  add column if not exists platform_role text not null default 'member'
    check (platform_role in ('member', 'moderator', 'admin', 'owner')),
  add column if not exists banned_at timestamptz,
  add column if not exists ban_until timestamptz,
  add column if not exists ban_reason text,
  add column if not exists ban_category text,
  add column if not exists ban_subcategory text,
  add column if not exists banned_by uuid references public.profiles(id) on delete set null;

create table if not exists public.message_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  server_id uuid references public.servers(id) on delete set null,
  channel_id uuid references public.channels(id) on delete set null,
  dm_channel_id uuid references public.dm_channels(id) on delete set null,
  message_id uuid not null,
  message_excerpt text not null check (char_length(message_excerpt) <= 300),
  category text not null,
  subcategory text not null,
  reason text check (reason is null or char_length(reason) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text check (review_note is null or char_length(review_note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists message_reports_queue_idx
  on public.message_reports (status, created_at desc);
create index if not exists message_reports_reporter_idx
  on public.message_reports (reporter_id, created_at desc);
create index if not exists message_reports_reported_idx
  on public.message_reports (reported_user_id);
create unique index if not exists message_reports_pending_unique
  on public.message_reports (reporter_id, message_id) where status = 'pending';

create table if not exists public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid references public.profiles(id) on delete set null,
  action text not null
    check (action in ('ban', 'unban', 'role_change', 'report_approved', 'report_rejected', 'message_deleted')),
  category text,
  subcategory text,
  note text,
  report_id uuid references public.message_reports(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists moderation_log_created_idx
  on public.moderation_log (created_at desc);

alter table public.message_reports enable row level security;
alter table public.moderation_log enable row level security;

create or replace function public.is_platform_moderator(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = uid and platform_role in ('moderator', 'admin', 'owner')
  );
$$;

create or replace function public.ban_member(
  p_target uuid, p_category text, p_subcategory text, p_reason text, p_days integer
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles%rowtype;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  select * into v_target from public.profiles where id = p_target;
  if not found then raise exception 'target_not_found'; end if;
  if v_target.platform_role = 'owner' then raise exception 'cannot_ban_owner'; end if;
  if p_target = auth.uid() then raise exception 'cannot_ban_self'; end if;
  update public.profiles set
    banned_at = now(),
    ban_until = case when p_days is null then null else now() + (p_days || ' days')::interval end,
    ban_reason = nullif(btrim(p_reason), ''),
    ban_category = p_category,
    ban_subcategory = p_subcategory,
    banned_by = auth.uid()
  where id = p_target;
  insert into public.moderation_log (actor_id, target_id, action, category, subcategory, note)
  values (auth.uid(), p_target, 'ban', p_category, p_subcategory, p_reason);
end $$;

create or replace function public.unban_member(p_target uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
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
  if p_role not in ('member', 'moderator', 'admin') then raise exception 'invalid_role'; end if;
  select platform_role into v_current from public.profiles where id = p_target;
  if v_current = 'owner' then raise exception 'cannot_change_owner'; end if;
  update public.profiles set platform_role = p_role where id = p_target;
  insert into public.moderation_log (actor_id, target_id, action, note)
  values (auth.uid(), p_target, 'role_change', p_role);
end $$;

create or replace function public.set_report_status(
  p_report_id uuid, p_status text, p_note text
) returns void language plpgsql security definer set search_path = public as $$
declare v_report public.message_reports%rowtype;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  if p_status not in ('approved', 'rejected') then raise exception 'invalid_status'; end if;
  select * into v_report from public.message_reports where id = p_report_id;
  if not found then raise exception 'report_not_found'; end if;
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
declare v_report public.message_reports%rowtype;
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  select * into v_report from public.message_reports where id = p_report_id;
  if not found then raise exception 'report_not_found'; end if;
  if v_report.server_id is not null then
    delete from public.messages where id = v_report.message_id;
  else
    delete from public.dm_messages where id = v_report.message_id;
  end if;
  insert into public.moderation_log (actor_id, target_id, action, report_id)
  values (auth.uid(), v_report.reported_user_id, 'message_deleted', p_report_id);
end $$;

create or replace function public.search_platform_members(p_query text)
returns table (
  id uuid, display_name text, username text, avatar_url text,
  platform_role text, banned_at timestamptz, ban_until timestamptz,
  created_at timestamptz, pending_reports bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_moderator(auth.uid()) then
    raise exception 'moderator_required';
  end if;
  return query
    select p.id, p.display_name, p.username, p.avatar_url, p.platform_role,
      p.banned_at, p.ban_until, p.created_at,
      (select count(*) from public.message_reports r
        where r.reported_user_id = p.id and r.status = 'pending')::bigint
    from public.profiles p
    where p_query is null or btrim(p_query) = ''
      or p.display_name ilike '%' || btrim(p_query) || '%'
      or p.username ilike '%' || btrim(p_query) || '%'
    order by p.created_at desc
    limit 40;
end $$;

-- RLS: raporlar
drop policy if exists message_reports_insert_own on public.message_reports;
create policy message_reports_insert_own on public.message_reports
  for insert with check (auth.uid() = reporter_id and auth.uid() <> reported_user_id);
drop policy if exists message_reports_select_own on public.message_reports;
create policy message_reports_select_own on public.message_reports
  for select using (auth.uid() = reporter_id);
drop policy if exists message_reports_select_mod on public.message_reports;
create policy message_reports_select_mod on public.message_reports
  for select using (public.is_platform_moderator(auth.uid()));
drop policy if exists message_reports_update_mod on public.message_reports;
create policy message_reports_update_mod on public.message_reports
  for update using (public.is_platform_moderator(auth.uid()))
  with check (public.is_platform_moderator(auth.uid()));

-- RLS: ceza geçmişi sadece moderatörler
drop policy if exists moderation_log_select_mod on public.moderation_log;
create policy moderation_log_select_mod on public.moderation_log
  for select using (public.is_platform_moderator(auth.uid()));
drop policy if exists moderation_log_insert_mod on public.moderation_log;
create policy moderation_log_insert_mod on public.moderation_log
  for insert with check (public.is_platform_moderator(auth.uid()));

-- Platform sahibi
update public.profiles set platform_role = 'owner'
where id = (select id from auth.users where email = 'asfurkan140@gmail.com');

-- Realtime
do $$
begin
  alter publication supabase_realtime add table public.message_reports;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.moderation_log;
exception when duplicate_object then null; end $$;
