# Supabase kurulumu — Vyrara b0.0.7

## 1. Şemayı yükle

Supabase Dashboard → **SQL Editor** → **New query** → `schema.sql` içeriğini yapıştır → **Run**.
Canlı projede şema Supabase MCP `apply_migration` ile uygulandı; bu not kurulum referansıdır.
Tek seferde çalışır; tekrar çalıştırmak güvenlidir. Tablolar, tetikleyiciler, RLS yetkileri ve
Realtime yayını aynı sorguda kurulur. Projekten `.env` dosyasına `VITE_SUPABASE_URL` ve
`VITE_SUPABASE_ANON_KEY` yazılır; `service_role` anahtarı asla tarayıcıya girmez.

## 2. E-posta doğrulaması ZORUNLU (Dashboard ayarı — kodla değiştirilemez)

Bu ayar `schema.sql` veya migration ile değiştirilemez; **Supabase Dashboard** üzerinden yapılır:

1. Dashboard → **Authentication → Providers → Email** → **Confirm email** = **ON** → **Save**.
   (Bu alan kapalı kalırsa `signUp` oturumu hemen döner ve kayıt doğrulanmamış sayılır — güvenlik
   açığıdır. "İstemci kontrolü güvenlik değildir.")
2. Dashboard → **Authentication → URL Configuration**:
   - **Site URL** = `https://vyrara.vercel.app`
   - **Redirect URLs** listesine şunları ekleyin (her biri ayrı satır):
     - `https://vyrara.vercel.app/auth/callback`
     - `https://vyrara.vercel.app/verify-email`
     - `https://vyrara.vercel.app/reset-password`
3. **Save** sonrası yeni bir kayıtla test edin: `signUp` sonrası `session === null` olmalı,
   e-posta bağlantığına tıklanana kadar oturum açılmamalı; bağlantı sonrası
   `/auth/callback` → uygulamaya yönlendirme çalışmalı.

`auth.users` eklenince `handle_new_user()` tetikleyicisi profili yine kayıt anında oluşturur.
Doğrulamanın kapı olması **e-posta doğrulamasıdır**; `profiles.tester_approved` artık kapı değil,
yalnızca geriye uyumluluk için duran geçmiş kayıt alanıdır. `email_confirmed_at` alanı
`auth.users` tablosundadır; `public.profiles` içinde tutulmaz ve istemci tarafından yazılamaz.

## 3. Geçmiş tester onayı (`tester_approved`)

Artık erişim kapısı e-posta doğrulamasıdır. `tester_approved` yalnızca eski kayıtların taşıdığı
bir alan olarak DB'de kalır. Yeni kayıtlar için **onay verme gerekmez**; yine de eski bir kaydı
işaretlemek/geri almak gerekirse SQL Editor'da çalıştırın:

```sql
update public.profiles set tester_approved = true where username = 'kullanici_adi';
-- geri almak için false
```

Kullanıcı oturumdayken `refreshProfile()` ile arayüz yenilenir; aksi halde sayfayı yenileyin.
İstemci bu alanı değiştiremez: sütun seviyesinde yetki verilmediği gibi
`profiles_guard_tester_approved` tetikleyicisi de engeller (defense in depth).

## 4. Realtime kontrolü

`Database → Publications → supabase_realtime` içinde `public.messages`, `public.dm_messages`,
`public.friend_requests`, `public.friendships`, `public.dm_channels` ve `public.profiles` işaretli
olmalı. Şema ve migration bunları zaten ekler (tekrar ekleme hatası vermez).
Tarayıcıda kanal aboneliği açıkken başka bir oturumdan mesaj gönderin; `postgres_changes` olayı
`INSERT` olarak gelmelidir. RLS nedeniyle ilgili okuma politikası olmadan olay gelmez.

## 5. Arkadaşlık, DM ve davetler

- `friend_requests`: istek `pending` açılır, alıcı `accepted`/`rejected` kararını verir; atan isteği
  geri çekebilir. Kabulde `friendships` satırı yazılır (her çift `user_a < user_b` olarak tek satır).
- `dm_channels`: iki kişi arasında tek DM kanalı; `dm_messages` yalnızca kanal üyelerince okunur ve
  yazılır. Mesajın `author_id`'si oturumdaki kullanıcı olmak zorundadır.
- `server_invites`: 10 haneli alfanümerik kod sunucu sahibi/admin tarafından üretilir ve silinir; kod
  `anon` tarafından okunabilir. Katılım `server_members` tablosuna `member` rolüyle yazılır;
  `uses` sayacı yönetim tarafından güncellenir, istemcide güncelleme politikası yoktur.

## 6. Kategori sistemi ve sunucu silme

- `channel_categories` sunucuya bağlıdır; ad 2-40 karakter, `position` sıralamayı belirler ve
  `(server_id, name)` çifti benzersizdir. Kategorileri oturum açmış herkes okur; oluşturma,
  düzenleme ve silme yalnızca sunucu sahibi/admin tarafından yapılır.
- `channels.category_id` nullable bir bağlantıdır. İstemci kanal sorgularında `id, server_id,
category_id, name, topic, kind, position` alanlarını seçmelidir; kategori bilinmiyorsa alan `null`
  gelir. Bir kategori silindiğinde `on delete set null` kanalları kategorisiz bırakır, silmez.
- Sunucu silme (`servers_delete_owner`) yalnızca sahibe aittir. `on delete cascade` ile üyelikler,
  kategoriler, kanallar, mesajlar, reaksiyonlar ve davet kodları birlikte kaldırılır; profili silinen
  kullanıcının sahip olduğu sunucular da aynı zincirle silinir.

## 7. RLS notları

- Varsayılan red: policy olmayan her yol kapalıdır. Profiller `anon` + `authenticated` tarafından
  okunabilir; INSERT/DELETE yalnızca `security definer` tetikleyiciyle olur.
- Kullanıcı kendi profilinde `display_name`, `avatar_url`, `status`, `bio` (en fazla 160 karakter)
  ve `banner_url` yazabilir; `username` ve `tester_approved` istemciye kapalıdır.
- Sunucu düzenleme/silme sahibe; kanal ve kategori düzenleme/silme sahip veya admin'e ait; üye rolü değişikliği yalnızca sahip.
- Mesaj/reaction okuma artık sunucu üyeliğine bağlıdır (`is_channel_member`); geniş
  `messages_select_all` / `reactions_select_all` policy'leri kaldırıldı. Yazma ve silme `auth.uid()`
  ile bağlıdır; başkasının kaydına dokunulamaz. DM mesajları yalnızca kanalın iki üyesine açıktır
  (`is_dm_participant`). Arkadaşlık/DM kanalı açma, onaylanmış istek/arkadaşlık çifti gerektirir.
- SQL Editor (`postgres`) ve `service_role` RLS'i baypass eder; onay ve yönetim işlemleri oradan
  yapılır. Bu yüzden `service_role` anahtarını üretimde dahi frontend'e koymayın.

## 8. Avatar yükleme ve optimizasyon

- `avatars` bucket'ı public'dir (5 MB, `image/jpeg,png,webp,gif`); dosyalar herkes tarafından
  okunur (`avatars_public_read`). Yazma/güncelleme/silme ise `storage.objects` RLS ile yalnızca
  oturum açmış kullanıcının kendi klasörüne (`<auth.uid()>/...`) izin verir; istemci kontrolü
  güvenlik değildir, zorunlu kural budur.
- Yüklemeden önce görsel tarayıcıda Canvas ile merkezden kırpılır ve WebP (kalite 0.86) olarak
  kodlanır: banner **17:6 → 1360×480**, avatar **1:1 → 512×512** (Discord ölçüleri). Böylece resim
  profilde tam sığar, 5 MB sınırına takılmaz ve bant genişliği tasarruf edilir. Dosya yolu
  `<auth.uid()>/{avatar|banner}-{timestamp|uuid}.webp` olur; WebP zaten bucket'ın izinli
  MIME'larındandır. Kırpma/kodlama başarısızsa orijinal dosyaya düşülmez, net hata gösterilir.
- Dönen public URL `prefix === 'avatar'` ise `profiles.avatar_url`, `prefix === 'banner'` ise
  `profiles.banner_url` alanına yazılır; güncelleme sonrası `refreshProfile()` çağrılır.
- Profil değişiklikleri polling ile değil Realtime ile gelir: `public.profiles` de
  `supabase_realtime` publication'ındadır. `postgres_changes` aboneliği ile `UPDATE` olayları anında
  arayüze yansır (okuma politikası `profiles_select_public` olmadan olay gelmez).

## 9. b0.0.6 migration'ı: `20261130000001_dm_profile_visibility.sql`

Bu dosya profil alanlarını/görünürlüğünü, `avatars` bucket politika setini, arkadaşlık/DM RLS'ini
ve Realtime tablolarını günceller. **İdempotenttir**: tekrar çalıştırmak güvenlidir, veri silmez.

### Yöntem A — Supabase SQL Editor (en hızlısı)

1. Supabase Dashboard → **SQL Editor** → **New query**.
2. `supabase/migrations/20261130000001_dm_profile_visibility.sql` dosyasının içeriğini yapıştır.
3. **Run**. Hata yoksa aşağıdaki doğrulama sorgularını aynı editörde çalıştır.
4. Uygulamayı yenileyip iki oturumla DM/arkadaş akışını dene (Echo senaryoları).

### Yöntem B — Supabase CLI

```bash
supabase login
supabase link --project-ref <PROJE_REF>
supabase migration list
supabase db push
```

`db push`, henüz uygulanmamış migration'ları sırayla çalıştırır; `_supabase_migrations` tablosu
durumu tutar. CLI kurulu değilse veya proje için DB şifresi / access token yoksa bu yöntem
kullanılamaz — Yöntem A'yı kullanın.

### Bu makinede neden uygulanamadı

`supabase` CLI ve `gh` kurulu değil. `.env.local` / `.env.production` yalnızca
`VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` içeriyor; `service_role` anahtarı, DB şifresi ve
access token yok. Anon key üretim şemasını değiştirme yetkisine sahip değildir (RLS kapalı kapıyı
açmaz). Bu yüzden SQL **hazır ama canlıya uygulanmadı**; uygulamak için yukarıdaki yöntemlerden
biri ve yetkili oturum gerekir. Gizli değerler bu dosyaya veya çıktıya yazılmaz.

### Doğrulama sorguları

```sql
-- 1) Profil alanları
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
  and column_name in ('avatar_url','banner_url','bio','status','tester_approved')
order by column_name;

-- 2) RLS policy'leri (beklenen: 5 lokasyon tablosu + storage)
select schemaname, tablename, policyname, cmd
from pg_policies
where (schemaname = 'public' and tablename in
        ('profiles','friend_requests','friendships','dm_channels','dm_messages','messages'))
   or (schemaname = 'storage' and tablename = 'objects' and policyname like 'avatars_%')
order by schemaname, tablename, policyname;

-- 3) Realtime publication
select tablename from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
order by tablename;

-- 4) Storage bucket
select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'avatars';

-- 5) Yardımcı fonksiyonlar
select proname from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('is_server_member','is_channel_member','is_dm_participant')
order by proname;

-- 6) İstenmeyen geniş SELECT policy'leri kalmamalı (0 satır beklenir)
select tablename, policyname from pg_policies
where schemaname = 'public'
  and policyname in ('messages_select_all','reactions_select_all');
```

Ek güvenlik kontrolü: iki farklı oturumla (A ve B) A'nın DM kanal id'sini B'den okumayı deneyin;
`dm_messages` ve `dm_channels` için 0 satır dönmelidir. Aynı şekilde üye olunmayan bir sunucunun
`messages` satırları görünmemelidir. service_role ile yapılan yönetim işlemleri RLS'i bypass eder;
bunlar SQL Editor'dan yapılır ve asla frontend'e konmaz.
