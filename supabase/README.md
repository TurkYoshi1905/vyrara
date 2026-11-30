# Supabase kurulumu — Vyrara b0.0.6

## 1. Şemayı yükle

Supabase Dashboard → **SQL Editor** → **New query** → `schema.sql` içeriğini yapıştır → **Run**.
Canlı projede şema Supabase MCP `apply_migration` ile uygulandı; bu not kurulum referansıdır.
Tek seferde çalışır; tekrar çalıştırmak güvenlidir. Tablolar, tetikleyiciler, RLS yetkileri ve
Realtime yayını aynı sorguda kurulur. Projekten `.env` dosyasına `VITE_SUPABASE_URL` ve
`VITE_SUPABASE_ANON_KEY` yazılır; `service_role` anahtarı asla tarayıcıya girmez.

## 2. E-posta doğrulaması kapalıysa

`Authentication → Providers → Email → Confirm email = off` iken `signUp` oturumu hemen döndürür.
`auth.users` eklenince `handle_new_user()` tetikleyicisi profili kayıt anında oluşturur; uygulama
profili okur ve `tester_approved === true` değilse `/waiting` ekranında kalır. Doğrulama açıksa
oturum, e-posta bağlantısına tıklanana kadar `null` kalır; profil yine tetikleyiciyle oluşur.

## 3. Bir tester'ı onaylamak

SQL Editor'da çalıştır:

```sql
update public.profiles set tester_approved = true where username = 'kullanici_adi';
```

Geri almak için `false` yapmanız yeterli. Kullanıcı oturumdayken `refreshProfile()` ile
arayüz yenilenir; aksi halde sayfayı yenileyin. İstemci bu alanı değiştiremez: sütun seviyesinde
yetki verilmediği gibi `profiles_guard_tester_approved` tetikleyicisi de engeller.

## 4. Realtime kontrolü

`Database → Publications → supabase_realtime` içinde `public.messages`, `public.dm_messages` ve
`public.friend_requests` işaretli olmalı. Şema bunları zaten ekler (tekrar ekleme hatası vermez).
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
- Mesaj/reaction yazma ve silme `auth.uid()` ile bağlıdır; başkasının kaydına dokunulamaz.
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
