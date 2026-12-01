-- Vyrara b0.0.6 — 20261130000001_dm_profile_visibility.sql
--
-- Amaç: DM / arkadaşlık akışının ihtiyaç duyduğu profil alanlarını, görünür profil
-- okumasını, avatars bucket politika setini ve RLS sınırlarını tek seferde kurmak.
-- Sürüm değişmez: b0.0.6 / 0.0.6-beta / 30.11.2026.
--
-- Üretim güvenliği:
--   * Her ifade tekrar çalıştırılabilir (if not exists / drop ... if exists /
--     publication tablo kontrolü). Var olan veri silinmez, tablo yeniden yaratılmaz.
--   * İstemci kontrolüne güvenilmez: kimlik eşleşmeleri auth.uid() ile,
--     üyelik/katılım kontrolleri SECURITY INVOKER yardımcılarla zorlanır.
--   * service_role / DB şifresi bu dosyada yoktur ve asla istemciye verilmez.
--
-- Uygulama: Supabase SQL Editor > New query > içeriği yapıştır > Run.
--           veya `supabase link --project-ref <ref>` ardından `supabase db push`.
-- Not: CLI, `db push` sırasında migration'ı zaten bir transaction içinde çalıştırır;
--       bu yüzden dosyada açık BEGIN/COMMIT yoktur.

-- ---------------------------------------------------------------------------
-- 1) Profil alanları — eski kurulumlarda da görünür profil okuması çalışmalı.
-- ---------------------------------------------------------------------------

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists banner_url text;
alter table public.profiles add column if not exists bio text check (char_length(bio) <= 160);
alter table public.profiles add column if not exists status text not null default 'online'
  check (status in ('online', 'idle', 'dnd', 'invisible'));
alter table public.profiles add column if not exists tester_approved boolean not null default false;

-- DM sohbeti, arkadaş listesi ve üye listesi avatar/durum alanlarını okur.
-- Bu policy olmadan RLS varsayılan red nedeniyle gömülü profil select'leri boş döner.
drop policy if exists profiles_select_authenticated on public.profiles;
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles
  for select to anon, authenticated using (true);

-- Sütun seviyesi yetki: tester_approved ve username istemciye yazılabilir değil.
grant usage on schema public to anon, authenticated;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name, avatar_url, status) on public.profiles to authenticated;
grant update (bio, banner_url) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Yardımcı fonksiyonlar — RLS recursion'ını önler, auth.uid() dışarı alınmaz.
-- ---------------------------------------------------------------------------

create or replace function public.is_server_member(p_server_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1 from public.server_members sm
    where sm.server_id = p_server_id and sm.user_id = auth.uid()
  );
$$;

create or replace function public.is_channel_member(p_channel_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1 from public.channels c
    join public.server_members sm on sm.server_id = c.server_id
    where c.id = p_channel_id and sm.user_id = auth.uid()
  );
$$;

create or replace function public.is_dm_participant(p_dm_channel_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1 from public.dm_channels dc
    where dc.id = p_dm_channel_id
      and (dc.user_a = auth.uid() or dc.user_b = auth.uid())
  );
$$;

-- Varsayılan EXECUTE herkese açıktır; yalnızca oturum açmış kullanıcıya ver.
revoke all on function public.is_server_member(uuid) from public;
revoke all on function public.is_channel_member(uuid) from public;
revoke all on function public.is_dm_participant(uuid) from public;
grant execute on function public.is_server_member(uuid) to authenticated;
grant execute on function public.is_channel_member(uuid) to authenticated;
grant execute on function public.is_dm_participant(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Kanal mesajı / tepki: geniş authenticated SELECT'leri kaldır.
-- ---------------------------------------------------------------------------

drop policy if exists messages_select_all on public.messages;
drop policy if exists messages_select_channel_member on public.messages;
create policy messages_select_channel_member on public.messages
  for select to authenticated using (public.is_channel_member(channel_id));

drop policy if exists messages_insert_own on public.messages;
create policy messages_insert_own on public.messages
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_channel_member(channel_id));

drop policy if exists messages_update_own on public.messages;
create policy messages_update_own on public.messages
  for update to authenticated
  using (author_id = auth.uid() and public.is_channel_member(channel_id))
  with check (author_id = auth.uid() and public.is_channel_member(channel_id));

drop policy if exists messages_delete_own on public.messages;
create policy messages_delete_own on public.messages
  for delete to authenticated
  using (author_id = auth.uid() and public.is_channel_member(channel_id));

drop policy if exists reactions_select_all on public.reactions;
drop policy if exists reactions_select_visible_message on public.reactions;
create policy reactions_select_visible_message on public.reactions
  for select to authenticated
  using (exists (
    select 1 from public.messages m
    where m.id = reactions.message_id and public.is_channel_member(m.channel_id)
  ));

drop policy if exists reactions_insert_own on public.reactions;
create policy reactions_insert_own on public.reactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.messages m
      where m.id = reactions.message_id and public.is_channel_member(m.channel_id)
    )
  );

drop policy if exists reactions_delete_own on public.reactions;
create policy reactions_delete_own on public.reactions
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4) Arkadaşlık istekleri — requester/addressee eşleşmesi auth.uid() ile zorunlu.
-- ---------------------------------------------------------------------------

drop policy if exists friend_requests_select_own on public.friend_requests;
create policy friend_requests_select_own on public.friend_requests
  for select to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

-- 'accepted' doğrudan yazılamaz; onay yalnızca alıcının UPDATE hakkıdır.
drop policy if exists friend_requests_insert_own on public.friend_requests;
drop policy if exists friend_requests_insert_requester on public.friend_requests;
create policy friend_requests_insert_requester on public.friend_requests
  for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');

drop policy if exists friend_requests_update_addressee on public.friend_requests;
create policy friend_requests_update_addressee on public.friend_requests
  for update to authenticated
  using (addressee_id = auth.uid())
  with check (addressee_id = auth.uid() and status in ('accepted', 'rejected'));

drop policy if exists friend_requests_delete_requester on public.friend_requests;
create policy friend_requests_delete_requester on public.friend_requests
  for delete to authenticated using (requester_id = auth.uid());

-- Kimlik alanlarını UPDATE ile değiştirmek mümkün olmasın (sadece status).
revoke update on public.friend_requests from authenticated;
grant update (status) on public.friend_requests to authenticated;
grant select, insert, delete on public.friend_requests to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Arkadaşlıklar / DM kanalları — yalnızca kendi çifti, onaylı akış.
-- ---------------------------------------------------------------------------

drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships
  for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

drop policy if exists friendships_insert_own on public.friendships;
create policy friendships_insert_own on public.friendships
  for insert to authenticated
  with check (
    (user_a = auth.uid() or user_b = auth.uid())
    and exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and ((fr.requester_id = user_a and fr.addressee_id = user_b)
          or (fr.requester_id = user_b and fr.addressee_id = user_a))
    )
  );

drop policy if exists friendships_delete_own on public.friendships;
create policy friendships_delete_own on public.friendships
  for delete to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

drop policy if exists dm_channels_select_own on public.dm_channels;
create policy dm_channels_select_own on public.dm_channels
  for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

-- user_a < user_b şemada zorunlu; arkadaş çifti dışında kanal açılamaz.
drop policy if exists dm_channels_insert_own on public.dm_channels;
create policy dm_channels_insert_own on public.dm_channels
  for insert to authenticated
  with check (
    (user_a = auth.uid() or user_b = auth.uid())
    and exists (
      select 1 from public.friendships f
      where f.user_a = dm_channels.user_a and f.user_b = dm_channels.user_b
    )
  );

grant select, insert, delete on public.friendships, public.dm_channels to authenticated;

-- ---------------------------------------------------------------------------
-- 6) DM mesajları — okuma/yazma yalnızca kanalın iki üyesi.
-- ---------------------------------------------------------------------------

drop policy if exists dm_messages_select_member on public.dm_messages;
create policy dm_messages_select_member on public.dm_messages
  for select to authenticated using (public.is_dm_participant(dm_channel_id));

drop policy if exists dm_messages_insert_own on public.dm_messages;
drop policy if exists dm_messages_insert_member on public.dm_messages;
create policy dm_messages_insert_member on public.dm_messages
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_dm_participant(dm_channel_id));

drop policy if exists dm_messages_update_own on public.dm_messages;
create policy dm_messages_update_own on public.dm_messages
  for update to authenticated
  using (author_id = auth.uid() and public.is_dm_participant(dm_channel_id))
  with check (author_id = auth.uid() and public.is_dm_participant(dm_channel_id));

drop policy if exists dm_messages_delete_own on public.dm_messages;
create policy dm_messages_delete_own on public.dm_messages
  for delete to authenticated
  using (author_id = auth.uid() and public.is_dm_participant(dm_channel_id));

grant select, insert, update, delete on public.dm_messages to authenticated;

-- ---------------------------------------------------------------------------
-- 7) Storage — avatars bucket'ı public, yazma yalnızca sahibin klasörü.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars', 'avatars', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects
  for select to public using (bucket_id = 'avatars');

drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 8) Realtime — ALTER PUBLICATION idempotent kontrolü (ON CONFLICT yok).
-- ---------------------------------------------------------------------------

do $$
declare
  target_table text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  foreach target_table in array array[
    'profiles', 'dm_messages', 'friend_requests', 'friendships', 'dm_channels', 'messages'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', target_table);
    end if;
  end loop;
end
$$;

-- Doğrulama sorguları supabase/README.md §9'da listelenmiştir.
