-- Vyrara 0.2.1: Keşfet, sunucu sıralaması, 100 sunucu limiti, cihaz bazlı ses tercihleri.
-- 1) Keşfet: servers.discover_enabled + get_discover_servers RPC (güvenli alanlar).
-- 2) Sıralama: server_members.position (kullanıcı başına kendi sırası) + reorder RPC.
-- 3) Limit: kullanıcı başına en fazla 100 üyelik (DB tetikleyicisi güvence).
-- 4) Ses: audio_preferences (user_id, device_key) — telefon ve PC ayrı satır tutar.

alter table public.servers
  add column if not exists discover_enabled boolean not null default false;

alter table public.server_members
  add column if not exists position integer;

-- Mevcut üyelikleri katılım tarihine göre numaralandır (yalnızca position boş olanlar).
update public.server_members sm
set position = ranked.rn
from (
  select user_id, server_id,
         row_number() over (partition by user_id order by joined_at asc, server_id) as rn
  from public.server_members
) ranked
where sm.user_id = ranked.user_id
  and sm.server_id = ranked.server_id
  and sm.position is null;

create or replace function public.enforce_server_limit ()
returns trigger
language plpgsql
as $$
begin
  -- Zaten üye olunan sunucuya yeniden katılım (upsert) limiti tetiklemez.
  if exists (
    select 1 from public.server_members
    where user_id = new.user_id and server_id = new.server_id
  ) then
    return new;
  end if;

  if (select count(*) from public.server_members where user_id = new.user_id) >= 100 then
    raise exception 'Sunucu sınırına ulaştınız (100).' using hint = 'SERVER_LIMIT_REACHED';
  end if;

  -- Sıra verilmemişse listenin sonuna ekle.
  if new.position is null then
    select coalesce(max(position), 0) + 1
      into new.position
      from public.server_members
      where user_id = new.user_id;
  end if;

  return new;
end $$;

drop trigger if exists server_members_limit on public.server_members;
create trigger server_members_limit
  before insert on public.server_members
  for each row execute function public.enforce_server_limit ();

create or replace function public.reorder_servers (p_order uuid[])
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  idx integer := 0;
  sid uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Yetkisiz işlem';
  end if;

  foreach sid in array p_order loop
    idx := idx + 1;
    update public.server_members
      set position = idx
      where user_id = (select auth.uid()) and server_id = sid;
  end loop;
end $$;

revoke all on function public.reorder_servers (uuid[]) from public;
grant execute on function public.reorder_servers (uuid[]) to authenticated;

create or replace function public.get_discover_servers ()
returns table (
  id uuid,
  name text,
  description text,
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
    s.id,
    s.name,
    s.description,
    s.icon_url,
    s.banner_url,
    s.created_at,
    (select count(*) from public.server_members sm where sm.server_id = s.id),
    (
      select count(distinct ps.user_id)
      from public.presence_sessions ps
      join public.server_members sm2 on sm2.user_id = ps.user_id
      where sm2.server_id = s.id
        and ps.expires_at > now()
        and ps.activity = 'online'
        and exists (
          select 1 from public.profiles p
          where p.id = ps.user_id and p.status not in ('dnd', 'invisible')
        )
    ),
    (
      (select auth.uid()) is not null
      and exists (
        select 1 from public.server_members sm3
        where sm3.server_id = s.id and sm3.user_id = (select auth.uid())
      )
    )
  from public.servers s
  where s.discover_enabled
  order by
    (select count(*) from public.server_members sm4 where sm4.server_id = s.id) desc,
    s.created_at desc
  limit 100;
$$;

revoke all on function public.get_discover_servers () from public;
grant execute on function public.get_discover_servers () to authenticated;

create table if not exists public.audio_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  device_key text not null check (char_length(device_key) between 8 and 80),
  mic_device_id text,
  mic_label text,
  output_device_id text,
  output_label text,
  mic_volume integer not null default 80 check (mic_volume between 0 and 100),
  output_volume integer not null default 80 check (output_volume between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, device_key)
);

alter table public.audio_preferences enable row level security;

drop policy if exists audio_preferences_select_own on public.audio_preferences;
create policy audio_preferences_select_own on public.audio_preferences
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists audio_preferences_write_own on public.audio_preferences;
create policy audio_preferences_write_own on public.audio_preferences
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists audio_preferences_update_own on public.audio_preferences;
create policy audio_preferences_update_own on public.audio_preferences
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists audio_preferences_delete_own on public.audio_preferences;
create policy audio_preferences_delete_own on public.audio_preferences
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.audio_preferences from anon, authenticated;
grant select, insert, update, delete on public.audio_preferences to authenticated;
