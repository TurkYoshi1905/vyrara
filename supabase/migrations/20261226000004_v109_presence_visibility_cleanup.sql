-- Vyrara 1.0.9: Presence görünürlüğü ve temizliği.
-- 1) presence_sessions SELECT politikası yalnızca ortak sunucuyu kapsıyordu;
--    sunucu paylaşmayan arkadaş/DM kişilerinin oturumları görünmez olurdu.
--    Artık arkadaşlık, DM kanalı ve arkadaşlık isteği ilişkisi de yeterlidir.
-- 2) Davet önizlemesindeki online_count bayat profiles.status yerine canlı
--    presence oturumlarından sayılır.
-- 3) Süresi dolmuş oturum satırları pg_cron ile periyodik temizlenir
--    (pg_cron yoksa migration yine de başarıyla tamamlanır).

drop policy if exists presence_sessions_select_shared on public.presence_sessions;
create policy presence_sessions_select_shared on public.presence_sessions
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.server_members mine
      join public.server_members theirs
        on theirs.server_id = mine.server_id
      where mine.user_id = (select auth.uid())
        and theirs.user_id = presence_sessions.user_id
    )
    or exists (
      select 1
      from public.friendships f
      where (f.user_a = (select auth.uid()) and f.user_b = presence_sessions.user_id)
         or (f.user_b = (select auth.uid()) and f.user_a = presence_sessions.user_id)
    )
    or exists (
      select 1
      from public.dm_channels d
      where (d.user_a = (select auth.uid()) and d.user_b = presence_sessions.user_id)
         or (d.user_b = (select auth.uid()) and d.user_a = presence_sessions.user_id)
    )
    or exists (
      select 1
      from public.friend_requests fr
      where (fr.requester_id = (select auth.uid()) and fr.addressee_id = presence_sessions.user_id)
         or (fr.addressee_id = (select auth.uid()) and fr.requester_id = presence_sessions.user_id)
    )
  );

create or replace function public.get_invite_preview(p_code text)
returns table (
  code text,
  server_id uuid,
  server_name text,
  icon_url text,
  banner_url text,
  created_at timestamptz,
  member_count bigint,
  online_count bigint,
  is_member boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.code,
    s.id,
    s.name,
    s.icon_url,
    s.banner_url,
    s.created_at,
    (select count(*) from public.server_members sm where sm.server_id = s.id),
    (
      select count(distinct sm.user_id)
      from public.server_members sm
      join public.profiles p on p.id = sm.user_id
      where sm.server_id = s.id
        and p.status not in ('dnd', 'invisible')
        and exists (
          select 1
          from public.presence_sessions ps
          where ps.user_id = sm.user_id
            and ps.expires_at > now()
            and ps.activity = 'online'
        )
    ),
    (
      (select auth.uid()) is not null
      and exists (
        select 1 from public.server_members sm
        where sm.server_id = s.id and sm.user_id = (select auth.uid())
      )
    )
  from public.server_invites i
  join public.servers s on s.id = i.server_id
  where i.code = p_code;
$$;

revoke all on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;

do $$
begin
  begin
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid)
      from cron.job
      where jobname = 'vyrara-presence-cleanup';
    perform cron.schedule(
      'vyrara-presence-cleanup',
      '*/10 * * * *',
      $cron$delete from public.presence_sessions where expires_at < now() - interval '1 day'$cron$
    );
  exception
    when others then
      raise notice 'pg_cron temizlik görevi kurulamadı: %', sqlerrm;
  end;
end $$;
