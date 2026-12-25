-- Vyrara 0.1.6: Mesaj tepkileri, sunucu özel emojileri (50 sınır) ve
-- "İfade Oluştur ve Düzenle" (manage_expressions) yetkisinin DB tarafında zorlanması.
-- Tekrar çalıştırmak güvenlidir (if not exists / drop policy if exists / on conflict).

-- ---------------------------------------------------------------------------
-- 0) Canlıda var olan ancak repo migration'larında eksik kalan profil kolonları
--    (presence heartbeat bunları yazar).
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists last_device text
  check (last_device is null or last_device in ('desktop', 'mobile'));
alter table public.profiles add column if not exists last_seen_at timestamptz;
grant update (last_device, last_seen_at) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 1) Yetki yardımcısı: has_server_permission
--    Sıra: sunucu sahibi -> base owner/admin üye -> özel rolde administrator
--    -> özel rolde istenen yetki. SECURITY INVOKER: çağıran üye kendi
--    sunucusunun rol satırlarını zaten okuyabildiği için recursion olmaz.
-- ---------------------------------------------------------------------------
create or replace function public.has_server_permission(p_server_id uuid, p_permission text)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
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
              and (sr.permissions @> array[p_permission]
                   or sr.permissions @> array['administrator'])
          )
        )
    )
  );
$$;

revoke all on function public.has_server_permission(uuid, text) from public, anon;
grant execute on function public.has_server_permission(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2) server_emojis tablosu
-- ---------------------------------------------------------------------------
create table if not exists public.server_emojis (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  name text not null check (name ~ '^[a-z0-9_]{2,32}$'),
  storage_path text not null unique,
  image_url text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists server_emojis_server_name_lower_uq
  on public.server_emojis (server_id, lower(name));
create index if not exists server_emojis_server_idx
  on public.server_emojis (server_id, created_at);

-- 50 emoji limiti: advisory lock ile eşzamanlı 50. yükleme yarışı kapanır.
create or replace function public.server_emojis_limit_guard()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('server_emojis:' || new.server_id::text));
  if (select count(*) from public.server_emojis where server_id = new.server_id) >= 50 then
    raise exception 'Sunucu emoji limiti doldu (50)';
  end if;
  return new;
end;
$$;

drop trigger if exists server_emojis_limit on public.server_emojis;
create trigger server_emojis_limit
  before insert on public.server_emojis
  for each row execute function public.server_emojis_limit_guard();

alter table public.server_emojis enable row level security;

drop policy if exists server_emojis_select_member on public.server_emojis;
create policy server_emojis_select_member on public.server_emojis
  for select to authenticated
  using (
    public.is_server_member(server_id)
    or exists (
      select 1 from public.servers s
      where s.id = server_id and s.owner_id = auth.uid()
    )
  );

drop policy if exists server_emojis_insert_manager on public.server_emojis;
create policy server_emojis_insert_manager on public.server_emojis
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.has_server_permission(server_id, 'manage_expressions')
    and storage_path = server_id::text || '/' || id::text || '.png'
  );

-- Yeniden adlandırma dışında kolon güncellemesi yok (sütun grant'i + politika).
drop policy if exists server_emojis_update_manager on public.server_emojis;
create policy server_emojis_update_manager on public.server_emojis
  for update to authenticated
  using (public.has_server_permission(server_id, 'manage_expressions'))
  with check (public.has_server_permission(server_id, 'manage_expressions'));

drop policy if exists server_emojis_delete_manager on public.server_emojis;
create policy server_emojis_delete_manager on public.server_emojis
  for delete to authenticated
  using (public.has_server_permission(server_id, 'manage_expressions'));

revoke all on public.server_emojis from anon, authenticated;
grant select, insert, delete on public.server_emojis to authenticated;
grant update (name) on public.server_emojis to authenticated;

-- ---------------------------------------------------------------------------
-- 3) reactions: özel emoji desteği (custom_emoji_id) + sunucu eşleşme trigger'ı
-- ---------------------------------------------------------------------------
alter table public.reactions
  add column if not exists custom_emoji_id uuid
    references public.server_emojis (id) on delete cascade;

-- Eski PK (message_id, user_id, emoji) özel emojiyi taşıyamaz; partial unique'ler alır.
-- PK, NOT NULL kısıtından önce kaldırılmalı.
alter table public.reactions drop constraint if exists reactions_pkey;

alter table public.reactions alter column emoji drop not null;

drop index if exists public.reactions_msg_user_emoji_uq;
create unique index reactions_msg_user_emoji_uq
  on public.reactions (message_id, user_id, emoji)
  where emoji is not null;

drop index if exists public.reactions_msg_user_custom_uq;
create unique index reactions_msg_user_custom_uq
  on public.reactions (message_id, user_id, custom_emoji_id)
  where custom_emoji_id is not null;

alter table public.reactions
  drop constraint if exists reactions_emoji_xor_custom,
  add constraint reactions_emoji_xor_custom check (
    (emoji is not null and custom_emoji_id is null)
    or (emoji is null and custom_emoji_id is not null)
  );

create index if not exists reactions_custom_emoji_idx
  on public.reactions (custom_emoji_id);

-- FK tek başına yetmez: özel emojinin sunucusu, mesajın kanalının sunucusu olmalı.
create or replace function public.reactions_guard_custom_emoji()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.custom_emoji_id is not null then
    if not exists (
      select 1
      from public.server_emojis e
      join public.channels c on c.server_id = e.server_id
      join public.messages m on m.id = new.message_id
      where e.id = new.custom_emoji_id and c.id = m.channel_id
    ) then
      raise exception 'Özel emoji bu kanalın sunucusuna ait değil';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists reactions_guard_custom on public.reactions;
create trigger reactions_guard_custom
  before insert or update on public.reactions
  for each row execute function public.reactions_guard_custom_emoji();

alter table public.reactions replica identity full;

-- ---------------------------------------------------------------------------
-- 4) dm_reactions (0.1.6'da DM tepkileri Unicode-only)
-- ---------------------------------------------------------------------------
create table if not exists public.dm_reactions (
  dm_message_id uuid not null references public.dm_messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (dm_message_id, user_id, emoji)
);

create index if not exists dm_reactions_message_idx
  on public.dm_reactions (dm_message_id);

alter table public.dm_reactions enable row level security;
alter table public.dm_reactions replica identity full;

drop policy if exists dm_reactions_select_member on public.dm_reactions;
create policy dm_reactions_select_member on public.dm_reactions
  for select to authenticated
  using (public.is_dm_participant(dm_message_id));

drop policy if exists dm_reactions_insert_own on public.dm_reactions;
create policy dm_reactions_insert_own on public.dm_reactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_dm_participant(dm_message_id));

drop policy if exists dm_reactions_delete_own on public.dm_reactions;
create policy dm_reactions_delete_own on public.dm_reactions
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.dm_reactions from anon, authenticated;
grant select, insert, delete on public.dm_reactions to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Storage: server-emojis bucket'ı (public read, yönetici yazma/silme)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('server-emojis', 'server-emojis', true, 262144, array['image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = 262144,
      allowed_mime_types = array['image/png'];

drop policy if exists server_emojis_public_read on storage.objects;
create policy server_emojis_public_read on storage.objects
  for select to public
  using (bucket_id = 'server-emojis');

drop policy if exists server_emojis_manager_insert on storage.objects;
create policy server_emojis_manager_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'server-emojis'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f-]{27}$'
        then public.has_server_permission(((storage.foldername(name))[1])::uuid, 'manage_expressions')
      else false
    end
  );

drop policy if exists server_emojis_manager_delete on storage.objects;
create policy server_emojis_manager_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'server-emojis'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f-]{27}$'
        then public.has_server_permission(((storage.foldername(name))[1])::uuid, 'manage_expressions')
      else false
    end
  );

-- ---------------------------------------------------------------------------
-- 6) Realtime publication
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  foreach table_name in array array['reactions', 'dm_reactions', 'server_emojis'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;
