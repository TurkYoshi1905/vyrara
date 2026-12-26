-- Vyrara 1.1.0: Davet bağlantısı kontrolleri.
-- Yeni alanlar: expires_at (süre), max_uses (kullanım limiti; uses sayacı zaten vardı
-- ama hiç artırılmıyordu), channel_id (katılınca düşülecek kanal), is_temporary
-- (geçici üyelik: süresi dolan bağlantıda rol atanmamış üyeler otomatik çıkarılır).
-- get_invite_preview artık süresi dolmuş / limiti dolmuş davetleri döndürmez.

alter table public.server_invites
  add column if not exists expires_at timestamptz,
  add column if not exists max_uses integer check (max_uses is null or max_uses > 0),
  add column if not exists channel_id uuid references public.channels (id) on delete set null,
  add column if not exists is_temporary boolean not null default false;

alter table public.server_members
  add column if not exists temporary_until timestamptz;

create index if not exists server_invites_creator_idx
  on public.server_invites (server_id, created_by, created_at desc);

drop function if exists public.get_invite_preview (text);

create function public.get_invite_preview (p_code text)
returns table (
  code text,
  server_id uuid,
  server_name text,
  icon_url text,
  banner_url text,
  created_at timestamptz,
  member_count bigint,
  online_count bigint,
  is_member boolean,
  channel_id uuid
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
    ),
    i.channel_id
  from public.server_invites i
  join public.servers s on s.id = i.server_id
  where i.code = p_code
    and (i.expires_at is null or i.expires_at > now())
    and (i.max_uses is null or i.uses < i.max_uses);
$$;

revoke all on function public.get_invite_preview (text) from public;
grant execute on function public.get_invite_preview (text) to anon, authenticated;

-- Davet modalının kendi geçerli bağlantısını yeniden kullanması için.
create or replace function public.get_my_latest_invite (p_server uuid)
returns table (
  code text,
  channel_id uuid,
  expires_at timestamptz,
  max_uses integer,
  is_temporary boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select i.code, i.channel_id, i.expires_at, i.max_uses, i.is_temporary
  from public.server_invites i
  where i.server_id = p_server
    and i.created_by = (select auth.uid())
    and (i.expires_at is null or i.expires_at > now())
    and (i.max_uses is null or i.uses < i.max_uses)
  order by i.created_at desc
  limit 1;
$$;

revoke all on function public.get_my_latest_invite (uuid) from public;
grant execute on function public.get_my_latest_invite (uuid) to authenticated;

-- Katılım anında çağrılır: geçerliliği doğrular, ilk kez katılanlarda sayacı
-- atomik artırır ve geçici üyelik bitişini döndürür.
create or replace function public.redeem_invite (p_code text)
returns table (
  server_id uuid,
  channel_id uuid,
  temporary_until timestamptz
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  inv public.server_invites%rowtype;
  already boolean;
  updated_count integer;
begin
  if (select auth.uid()) is null then
    return;
  end if;

  select * into inv from public.server_invites where code = p_code;
  if not found then
    return;
  end if;
  if inv.expires_at is not null and inv.expires_at <= now() then
    return;
  end if;
  if inv.max_uses is not null and inv.uses >= inv.max_uses then
    return;
  end if;

  select exists (
    select 1 from public.server_members sm
    where sm.server_id = inv.server_id and sm.user_id = (select auth.uid())
  ) into already;

  if not already then
    update public.server_invites
      set uses = uses + 1
      where code = p_code
        and (max_uses is null or uses < max_uses)
        and (expires_at is null or expires_at > now());
    get diagnostics updated_count = ROW_COUNT;
    if updated_count = 0 then
      return;
    end if;
  end if;

  return query select
    inv.server_id,
    inv.channel_id,
    case when inv.is_temporary then inv.expires_at else null end;
end $$;

revoke all on function public.redeem_invite (text) from public;
grant execute on function public.redeem_invite (text) to authenticated;

-- Geçici üyelerin ve süresi dolmuş davetlerin periyodik temizliği (pg_cron yoksa atlanır).
do $$
begin
  begin
    create extension if not exists pg_cron;
    perform cron.unschedule (jobid)
      from cron.job
      where jobname = 'vyrara-invite-cleanup';
    perform cron.schedule (
      'vyrara-invite-cleanup',
      '*/10 * * * *',
      $cron$
        delete from public.server_members sm
        where sm.temporary_until is not null
          and sm.temporary_until < now()
          and sm.role = 'member'
          and not exists (
            select 1 from public.server_member_roles smr
            where smr.server_id = sm.server_id and smr.user_id = sm.user_id
          );
        delete from public.server_invites
        where expires_at is not null
          and expires_at < now() - interval '30 days'
      $cron$
    );
  exception
    when others then
      raise notice 'pg_cron davet temizliği kurulamadı: %', sqlerrm;
  end;
end $$;
