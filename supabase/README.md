# Supabase kurulumu — Vyrara b0.0.2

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

`Database → Publications → supabase_realtime` içinde `public.messages` işaretli olmalı. Şema
bunu zaten ekler (tekrar ekleme hatası vermez). Tarayıcıda kanal aboneliği açıkken başka bir
oturumdan mesaj gönderin; `postgres_changes` olayı `INSERT` olarak gelmelidir. RLS nedeniyle
okuma politikası (`messages_select_all`) olmadan olay gelmez.

## 5. RLS notları

- Varsayılan red: policy olmayan her yol kapalıdır. Profiller `anon` + `authenticated` tarafından
  okunabilir; INSERT/DELETE yalnızca `security definer` tetikleyiciyle olur.
- Kullanıcı kendi profilinde yalnızca `display_name`, `avatar_url`, `status` yazabilir;
  `username` ve `tester_approved` istemciye kapalıdır.
- Mesaj/reaction yazma ve silme `auth.uid()` ile bağlıdır; başkasının kaydına dokunulamaz.
- SQL Editor (`postgres`) ve `service_role` RLS'i baypass eder; onay ve yönetim işlemleri oradan
  yapılır. Bu yüzden `service_role` anahtarını üretimde dahi frontend'e koymayın.
