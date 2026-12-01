-- Vyrara — Supabase şeması b0.0.7 (Faz 0-2: auth, e-posta doğrulaması, sohbet, arkadaşlık/DM ve davetler)
--
-- Kurulum: Supabase Dashboard > SQL Editor > New query > bu dosyanın içeriğini yapıştır > Run.
-- Tek seferde çalışır; tekrar çalıştırmak güvenlidir (if not exists / drop ... if exists).
-- Sıra önemli: tablolar -> fonksiyonlar -> tetikleyiciler -> RLS -> yetkiler -> Realtime.
-- Güvenlik: service_role anahtarı asla tarayıcıya gönderilmez; yönetici işlemleri SQL Editor'dan yapılır.

-- ---------------------------------------------------------------------------
-- 1) Tablolar
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 2 and 40),
  avatar_url text,
  bio text check (char_length(bio) <= 160),
  banner_url text,
  status text not null default 'online' check (status in ('online', 'idle', 'dnd', 'invisible')),
  -- Not (b0.0.7): artık e-posta doğrulaması kapıdır (Dashboard: Confirm email = ON);
  -- tester_approved yalnızca geçmiş kayıt / geri uyumluluk alanıdır, erişim kontrolü için okunmaz.
  tester_approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Mevcut projelerde tablo zaten varsa profil alanları eklenir (görünür profil okuması bunlara bağlı).
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists banner_url text;
alter table public.profiles add column if not exists bio text check (char_length(bio) <= 160);
alter table public.profiles add column if not exists status text not null default 'online'
  check (status in ('online', 'idle', 'dnd', 'invisible'));
-- b0.0.7: e-posta doğrulaması kapı; tester_approved yalnızca geçmiş kayıt (bkz. üstteki not).
alter table public.profiles add column if not exists tester_approved boolean not null default false;

create table if not exists public.servers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  description text,
  icon_url text,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.server_members (
  server_id uuid not null references public.servers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

-- Kanallar sunucu içinde kategorilere gruplanır; kategori silinirse kanal kategorisiz kalır.
create table if not exists public.channel_categories (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (server_id, name)
);

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  category_id uuid references public.channel_categories (id) on delete set null,
  name text not null check (name ~ '^[a-z0-9_-]{2,40}$'),
  topic text,
  kind text not null default 'text' check (kind in ('text', 'voice')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (server_id, name)
);

-- Mevcut projelerde kanallar tablosu zaten varsa kategori bağlantısı eklenir.
alter table public.channels add column if not exists category_id uuid
  references public.channel_categories (id) on delete set null;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

create table if not exists public.reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

-- Arkadaşlık istekleri: aynı çift için tek satır, kendine istek yok.
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);

-- Arkadaşlıklar her çift için tek yönde tutulur (user_a < user_b).
create table if not exists public.friendships (
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

-- İki kullanıcı arasında tek DM kanalı (user_a < user_b).
create table if not exists public.dm_channels (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  dm_channel_id uuid not null references public.dm_channels (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

-- Sunucu davet kodları: 10 haneli alfanümerik, sahip/admin tarafından üretilir.
create table if not exists public.server_invites (
  code text primary key check (code ~ '^[A-Za-z0-9]{10}$'),
  server_id uuid not null references public.servers (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  uses integer not null default 0
);

-- Sohbet akışı için sık kullanılan erişim yolları.
create index if not exists messages_channel_created_idx
  on public.messages (channel_id, created_at desc);
create index if not exists messages_author_idx on public.messages (author_id);
create index if not exists reactions_message_idx on public.reactions (message_id);
create index if not exists server_members_user_idx on public.server_members (user_id);
create index if not exists channels_server_idx on public.channels (server_id, position);
create index if not exists channel_categories_server_idx
  on public.channel_categories (server_id, position);
create index if not exists channels_category_idx on public.channels (category_id);
create index if not exists friend_requests_addressee_idx on public.friend_requests (addressee_id);
create index if not exists dm_channels_user_b_idx on public.dm_channels (user_b);
create index if not exists dm_messages_channel_created_idx
  on public.dm_messages (dm_channel_id, created_at desc);
create index if not exists server_invites_server_idx on public.server_invites (server_id);

-- Avatar dosyaları için public storage bucket'ı: 5 MB, yalnızca raster görseller.
-- Canlıda Supabase MCP apply_migration ile uygulandı; tekrar çalıştırmak güvenlidir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars', 'avatars', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 2) Fonksiyonlar
-- ---------------------------------------------------------------------------

-- Yeni auth kullanıcısıyla birlikte profil oluşturur. Meta veri yoksa e-postadan üretir.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  raw_display text;
  candidate text;
  suffix text;
begin
  raw_display := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if raw_display is null then
    raw_display := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;
  if raw_display is null or char_length(raw_display) < 2 then
    raw_display := 'Üye';
  end if;
  raw_display := left(raw_display, 40);

  raw_username := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if raw_username = '' then
    raw_username := lower(split_part(coalesce(new.email, ''), '@', 1));
  end if;
  raw_username := regexp_replace(raw_username, '[^a-z0-9_]', '', 'g');
  if raw_username = '' then
    raw_username := 'uye';
  end if;
  while char_length(raw_username) < 3 loop
    raw_username := raw_username || 'u';
  end loop;
  raw_username := left(raw_username, 20);

  -- Kullanıcı adı çakışırsa rastgele sayısal sonek ekle.
  candidate := raw_username;
  while exists (select 1 from public.profiles p where p.username = candidate) loop
    suffix := lpad(floor(random() * 100000000)::text, 8, '0');
    candidate := left(raw_username, 20 - char_length(suffix) - 1) || '_' || suffix;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, raw_display)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Sunucu açan kişiyi otomatik olarak 'owner' üye yapar.
create or replace function public.handle_new_server()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.server_members (server_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (server_id, user_id) do nothing;
  return new;
end;
$$;

-- RLS yardımcıları: SECURITY INVOKER ile çağıran kullanıcının izinleriyle
-- üyelik/katılım kontrolü yapar. channels/server_members SELECT herkese açık
-- olduğu için recursion gerekmez; SECURITY DEFINER linter uyarısı da doğmaz.
-- auth.uid() fonksiyon içinde okunur; keyfi kullanıcı id'si parametre alınmaz.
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

revoke all on function public.is_server_member(uuid) from public;
revoke all on function public.is_channel_member(uuid) from public;
revoke all on function public.is_dm_participant(uuid) from public;
grant execute on function public.is_server_member(uuid) to authenticated;
grant execute on function public.is_channel_member(uuid) to authenticated;
grant execute on function public.is_dm_participant(uuid) to authenticated;

-- İstemci kendi profilini güncelleyebilir ama onay bayrağına dokunamaz.
-- SECURITY DEFINER kullanmıyoruz: current_user, PostgREST'te 'authenticated' olur;
-- SQL Editor / service_role ('postgres', 'service_role') onaylayabilir.
create or replace function public.guard_profile_self_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'authenticated'
     and new.tester_approved is distinct from old.tester_approved then
    raise exception 'tester_approved yalnızca yönetici tarafından değiştirilebilir';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Tetikleyiciler
-- ---------------------------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists servers_add_owner on public.servers;
create trigger servers_add_owner
  after insert on public.servers
  for each row execute function public.handle_new_server();

drop trigger if exists profiles_guard_tester_approved on public.profiles;
create trigger profiles_guard_tester_approved
  before update on public.profiles
  for each row execute function public.guard_profile_self_update();

-- ---------------------------------------------------------------------------
-- 4) RLS — varsayılan red; aşağıda izin verilenler dışındaki yollar kapalı.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.servers enable row level security;
alter table public.server_members enable row level security;
alter table public.channels enable row level security;
alter table public.channel_categories enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.dm_channels enable row level security;
alter table public.dm_messages enable row level security;
alter table public.server_invites enable row level security;

-- Profiller toplulukça görünür; INSERT/DELETE yok (tetikleyici security definer yazar).
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists servers_select_all on public.servers;
create policy servers_select_all on public.servers
  for select to authenticated using (true);

drop policy if exists servers_insert_owner on public.servers;
create policy servers_insert_owner on public.servers
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists servers_update_owner on public.servers;
create policy servers_update_owner on public.servers
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists servers_delete_owner on public.servers;
create policy servers_delete_owner on public.servers
  for delete to authenticated using (owner_id = auth.uid());

drop policy if exists server_members_select_all on public.server_members;
create policy server_members_select_all on public.server_members
  for select to authenticated using (true);

-- Üye olurken rolü 'member' olmak zorunda; 'owner'/'admin' yalnızca yönetim tarafından.
drop policy if exists server_members_join_own on public.server_members;
create policy server_members_join_own on public.server_members
  for insert to authenticated
  with check (user_id = auth.uid() and role = 'member');

drop policy if exists server_members_leave_own on public.server_members;
create policy server_members_leave_own on public.server_members
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists server_members_delete_by_owner on public.server_members;
create policy server_members_delete_by_owner on public.server_members
  for delete to authenticated
  using (exists (
    select 1 from public.servers s where s.id = server_id and s.owner_id = auth.uid()
  ));

-- Rol değişikliği yalnızca sunucu sahibi tarafından yapılabilir.
drop policy if exists server_members_update_owner on public.server_members;
create policy server_members_update_owner on public.server_members
  for update to authenticated
  using (exists (
    select 1 from public.servers s where s.id = server_id and s.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.servers s where s.id = server_id and s.owner_id = auth.uid()
  ));

drop policy if exists channels_select_all on public.channels;
create policy channels_select_all on public.channels
  for select to authenticated using (true);

-- Kanal yazma/silme yalnızca sunucu sahibi veya yöneticisi; yeni sunucuda tetikleyici owner üyeliğini ekler.
drop policy if exists channels_insert_owner on public.channels;
create policy channels_insert_owner on public.channels
  for insert to authenticated
  with check (exists (
    select 1 from public.server_members sm
    where sm.server_id = channels.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

drop policy if exists channels_update_owner on public.channels;
create policy channels_update_owner on public.channels
  for update to authenticated
  using (exists (
    select 1 from public.server_members sm
    where sm.server_id = channels.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ))
  with check (exists (
    select 1 from public.server_members sm
    where sm.server_id = channels.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

drop policy if exists channels_delete_owner on public.channels;
create policy channels_delete_owner on public.channels
  for delete to authenticated
  using (exists (
    select 1 from public.server_members sm
    where sm.server_id = channels.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

-- Kategoriler herkese açık okunur; yazma/silme sunucu sahibi veya admin işidir.
drop policy if exists channel_categories_select_all on public.channel_categories;
create policy channel_categories_select_all on public.channel_categories
  for select to authenticated using (true);

drop policy if exists channel_categories_insert_manager on public.channel_categories;
create policy channel_categories_insert_manager on public.channel_categories
  for insert to authenticated
  with check (exists (
    select 1 from public.server_members sm
    where sm.server_id = channel_categories.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

drop policy if exists channel_categories_update_manager on public.channel_categories;
create policy channel_categories_update_manager on public.channel_categories
  for update to authenticated
  using (exists (
    select 1 from public.server_members sm
    where sm.server_id = channel_categories.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ))
  with check (exists (
    select 1 from public.server_members sm
    where sm.server_id = channel_categories.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

drop policy if exists channel_categories_delete_manager on public.channel_categories;
create policy channel_categories_delete_manager on public.channel_categories
  for delete to authenticated
  using (exists (
    select 1 from public.server_members sm
    where sm.server_id = channel_categories.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

-- Geniş authenticated SELECT kaldırıldı: kanal mesajı yalnızca o sunucunun üyesine görünür.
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

-- Tepkiler de görünür mesajın dışında sızdırılmamalı.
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

-- Arkadaşlık isteğini görenler isteği atan ve alıcıdır; kararı alıcı verir, geri çekme atana ait.
drop policy if exists friend_requests_select_own on public.friend_requests;
create policy friend_requests_select_own on public.friend_requests
  for select to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

-- Yeni istek daima 'pending' açılır; istemci 'accepted' yazarak onayı atlayamaz.
drop policy if exists friend_requests_insert_requester on public.friend_requests;
create policy friend_requests_insert_requester on public.friend_requests
  for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');

-- Kararı yalnızca alıcı verir ve durum 'accepted'/'rejected' dışına çıkamaz.
drop policy if exists friend_requests_update_addressee on public.friend_requests;
create policy friend_requests_update_addressee on public.friend_requests
  for update to authenticated
  using (addressee_id = auth.uid())
  with check (addressee_id = auth.uid() and status in ('accepted', 'rejected'));

drop policy if exists friend_requests_delete_requester on public.friend_requests;
create policy friend_requests_delete_requester on public.friend_requests
  for delete to authenticated using (requester_id = auth.uid());

drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships
  for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

-- Kendi çiftimiz bile olsa onaylanmış bir istek olmadan arkadaşlık kurulamaz.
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

-- DM kanalı yalnızca arkadaş çifti için açılabilir; yabancıya kanal açma yok.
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

-- DM mesajları yalnızca kanalın iki üyesi tarafından okunur ve yazılır.
drop policy if exists dm_messages_select_member on public.dm_messages;
create policy dm_messages_select_member on public.dm_messages
  for select to authenticated
  using (public.is_dm_participant(dm_channel_id));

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

-- Davet kodu herkesçe okunabilir; üretme ve silme sunucu sahibi/admin işidir.
drop policy if exists server_invites_select_public on public.server_invites;
create policy server_invites_select_public on public.server_invites
  for select to anon, authenticated using (true);

drop policy if exists server_invites_insert_owner on public.server_invites;
create policy server_invites_insert_owner on public.server_invites
  for insert to authenticated
  with check (exists (
    select 1 from public.server_members sm
    where sm.server_id = server_invites.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

drop policy if exists server_invites_delete_owner on public.server_invites;
create policy server_invites_delete_owner on public.server_invites
  for delete to authenticated
  using (exists (
    select 1 from public.server_members sm
    where sm.server_id = server_invites.server_id
      and sm.user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  ));

-- Storage RLS: bucket public olsa bile yazma/silme yalnızca sahibin kendi klasöründedir.
-- Klasör adı auth.uid() olduğundan istemci kontrolü değil, sunucu tarafı zorunluluktur.
-- Not: storage.objects zaten Supabase tarafından RLS'e alınmıştır; ALTER yetkisi yok.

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
-- 5) Nesne yetkileri — RLS ile birlikte ikinci güvenlik katmanı.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
-- Sütun seviyesi yetki: istemci profilde yalnızca bu alanları yazabilir.
grant update (display_name, avatar_url, status) on public.profiles to authenticated;
grant update (bio, banner_url) on public.profiles to authenticated;
grant execute on function public.guard_profile_self_update() to authenticated;

revoke all on public.servers, public.server_members, public.channels,
  public.channel_categories, public.messages, public.reactions from anon;
grant select, insert, update, delete on public.servers, public.server_members,
  public.channels, public.messages, public.reactions to authenticated;
grant select, insert, update, delete on public.channel_categories to authenticated;

revoke all on public.friend_requests, public.friendships, public.dm_channels,
  public.dm_messages, public.server_invites from anon;
grant select, insert, update, delete on public.friend_requests, public.friendships,
  public.dm_channels, public.dm_messages, public.server_invites to authenticated;
-- İstek satırında istemci yalnızca status alanını değiştirebilir; kimlik alanları sabit.
revoke update on public.friend_requests from authenticated;
grant update (status) on public.friend_requests to authenticated;
grant select on public.server_invites to anon;

-- ---------------------------------------------------------------------------
-- 6) Realtime — tekrar eklenirse hata vermemesi için publication kontrolü.
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  foreach table_name in array array[
    'messages', 'dm_messages', 'friend_requests', 'friendships', 'dm_channels', 'profiles'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end
$$;
