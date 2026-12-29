-- v0.2.4 follow-up: moderation hardening (B1/B2/B3)
-- B1: message_reports_update_mod bypassed set_report_status rank checks -> dropped.
-- B2: moderation_log_insert_mod allowed forged audit rows -> dropped
--     (log rows are written only by SECURITY DEFINER RPCs).
-- B3: is_platform_moderator is now session-aware (banned/revoked actor fails).
-- Also: unban clears the target's revoked_sessions rows; report queue lists
-- oldest pending first; list_moderation_log gains a server-side action filter.
-- Rollback: recreate the dropped policies / previous function bodies from
-- 20261228000001_v022_moderation.sql and 20261229000001_v024_security_core.sql.

drop policy if exists message_reports_update_mod on public.message_reports;
drop policy if exists moderation_log_insert_mod on public.moderation_log;

create or replace function public.is_platform_moderator(uid uuid)
returns boolean
language sql stable security definer
set search_path to 'public'
as $function$
  select exists (
    select 1 from public.profiles
    where id = uid and platform_role in ('moderator', 'admin', 'owner')
  )
  and (
    auth.uid() is null
    or uid <> auth.uid()
    or public.session_is_usable()
  );
$function$;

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
  -- Pre-ban sessions become usable again after an unban.
  delete from public.revoked_sessions where user_id = p_target;
  insert into public.moderation_log (actor_id, target_id, action)
  values (auth.uid(), p_target, 'unban');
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
    -- Bekleyenler once, en eskiden yeniye.
    order by case when r.status = 'pending' then 0 else 1 end,
             case when r.status = 'pending' then r.created_at end asc,
             r.created_at desc
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    offset greatest(0, coalesce(p_offset, 0));
end $$;

drop function if exists public.list_moderation_log(integer, integer);

create function public.list_moderation_log(
  p_limit integer default 50, p_offset integer default 0,
  p_actions text[] default null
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
      (select count(*) from public.moderation_log l2
        where p_actions is null or coalesce(array_length(p_actions, 1), 0) = 0
           or l2.action = any (p_actions))::bigint
    from public.moderation_log l
    join public.profiles ap on ap.id = l.actor_id
    left join public.profiles tp on tp.id = l.target_id
    where p_actions is null or coalesce(array_length(p_actions, 1), 0) = 0
       or l.action = any (p_actions)
    order by l.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 200))
    offset greatest(0, coalesce(p_offset, 0));
end $$;

revoke all on function public.is_platform_moderator(uuid) from public;
grant execute on function public.is_platform_moderator(uuid) to authenticated;
revoke all on function public.unban_member(uuid) from public;
grant execute on function public.unban_member(uuid) to authenticated;
revoke all on function public.list_message_reports(text, text, integer, integer) from public;
grant execute on function public.list_message_reports(text, text, integer, integer) to authenticated;
revoke all on function public.list_moderation_log(integer, integer, text[]) from public;
grant execute on function public.list_moderation_log(integer, integer, text[]) to authenticated;
