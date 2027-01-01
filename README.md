```
 __   __      _
 \ \ / /_   _| |__   ___ _ __ __ _ _ __ ___
  \ V /| | | | '_ \ / _ \ '__/ _` | '__/ _ \
   | | | |_| | | | |  __/ | | (_| | | |  __/
   |_|  \__,_|_| |_|\___|_|  \__,_|_|  \___|
```

# Vyrara — _Where the energy gathers._

**v0.2.7 · 01.01.2027 · Vyrara Labs — Discord şablon içe aktarma, zengin mesaj kartları, Android ve Windows uygulamaları, canlı üye sayacı**

## Nedir?

Vyrara, sohbet odaklı topluluk deneyimini sıfırdan kuran gerçek zamanlı bir uygulamadır. Kayıt olursun, e-postanı doğrularsın, sonra içeri girersin. Koyu zemin, elektrik mavisi `#3B82F6` ve asit yeşili `#B6FF3D` — mor yok, gürültü yok.

## Faz 1, 2 ve 3'te ne var?

- E-posta/şifre ile giriş ve dört alanlı kayıt (görünen ad, kullanıcı adı, e-posta, şifre)
- Supabase oturum yönetimi ve rota korumaları
- E-posta doğrulamasıyla kurulan oturum ve uygulama kabuğu
- Tasarım token sistemi, marka işareti ve Font Awesome ikonları
- Doğrudan rota açılışlarında çalışan SPA yönlendirmesi (Vercel)
- Sürüm kimliği ve değişiklik günlüğü dosyaları
- Gerçek sunucu/kanal navigasyonu ve sunucu oluşturma
- Üye listesi, mobil çekmece menü ve alt gezinme
- Durum güncelleme, yoğunluk ve hareket tercihleri
- Blur'lu Ayarlar modalı ve AGPL-3.0 lisans uyumu
- Supabase Realtime ile canlı mesaj akışı, mesaj gönderme ve emoji seçici
- Örnek sunucu yok; tüm veri gerçek Supabase projesinden gelir
- Sunucu ayarları modalı: Genel, Kanallar, Üyeler ve Roller sekmeleri
- Gelişmiş profil modalı: bio, avatar, banner ve canlı önizleme
- Yuvarlak sunucu ikonları ve sunucu işlemleri dropdown'u
- Üye Davet Et: 10 haneli davet kodu ve otomatik kopyalanan davet linki
- `/invite/:code` ile davete katılım akışı
- Arkadaşlar: kullanıcı adıyla istek gönderme, kabul/red
- DM sohbeti (Supabase Realtime)
- Son kullanılan kanal ve sunucu hatırlanıyor; yenilemede gereksiz yönlendirme yok
- Sohbet uygulamalarından ilham alan kategori oluşturma
- Kategori altında `+` butonuyla kanal açma
- Kanal ve kategori işlemleri için modal
- Kategori düzenleme ve silme
- Sunucu silme: sunucu adını yazarak onay
- Katmanlı kullanıcı paneli ve aranabilir üye listesi
- Kanal panelindeki gereksiz üst boşluk giderildi
- Vyrara logosundan DM sayfası: üç kolonlu düzen — solda her zaman görünür sunucu rayı, ortada DM/arkadaş listesi, sağda sohbet; arkadaş ekleme satır içinde, sunucuya tıklayınca sunucuya dönüş
- Bilgisayardan avatar/banner yükleme (Supabase Storage `avatars` bucket'ı)
- Realtime odaklı veri akışı: polling yok, istek yalnızca gerektiğinde
- Siyah/Beyaz tema; Türkçe/İngilizce dil seçimi renkli bayraklarla, yerel kayıtlı
- Sıkı gruplamalı mesaj listesi; üye listesinden gelişmiş profil modalı
- Üye listesi dört duruma göre gruplanıyor (ÇEVRİMİÇİ / BOŞTA / RAHATSIZ ETME / GÖRÜNMEZ)
- İki satırlık kullanıcı paneli; durum rozeti avatarın dışında
- Mesaj listesi ve arka planda hover, gruplama, kendi mesajı vurgusu; DM arayüzü cilalandı
- Avatar/banner 17:6 ve 1:1 merkez kırpmayla WebP olarak kaydediliyor
- Sekme arka plan kaynaklı yenilenme sorunu giderildi; TR/EN ve tema tercihleri yenilemede korunuyor
- Kayıt sonrası e-posta doğrulaması zorunlu; bekleme ekranı kaldırıldı
- Doğrulanmamış girişte “E-postanı doğrula” ekranı; doğrulama linki sonrası otomatik oturum
- Şifremi Unuttum ve şifre sıfırlama akışı; e-postalar Supabase Auth'dan geliyor
- Sunucular sol rayın üstünde; mesaj zamanı `GG.AA.YYYY HH:mm:ss`
- Şeffaf mesaj/üye satırları, mavi bağlantılar ve bağlantı önizleme kartı
- QA: doğrulama → callback → uygulama ve şifre sıfırlama senaryoları kayda geçti
- v0.1.6: Mesaj tepkileri (hover hızlı çubuğu + mobil uzun basma + tıklanabilir rozetler, canlı senkron), sunucu başına 50 özel emoji (128x128 şeffaf PNG editörü), Sunucu Ayarları → İfadeler sekmesi, `manage_expressions` yetkisi (DB `has_server_permission` + RLS) ve özel emoji tooltip sistemi
- v0.1.7: Yeni davet sayfası ve sohbet içi davet kartları (güvenli `get_invite_preview` RPC + istemci cache), Twemoji 404 düzeltmesi ve geniş emoji kataloğu, emoji seçici hizalama düzeltmesi, sunucu bazlı anlık üye listesi/sayaç düzeltmesi (hedefli profil sorgusu)
- v0.1.8: Sabit sol panelli tam uyumlu ayar modalları, tetikleyici üstünde açılan emoji seçici, güvenilir kapanan sunucu menüsü, mobil tam ekran ayarlar (kategori → detay) ve bildirim paneli, sunucu bazlı katılım tarihli profil kartı, mobil tepki menüsü düzeltmesi, Supabase senkronlu kayıtlı GIF'ler, medya indirme desteği, yenilenmiş PWA ikonları ve sosyal medya görsel paketi (`social-assets/`)
- v0.1.9: Oturum bazlı canlı durum (presence) sistemi — bayat çevrimiçi/Rahatsız Etme görünümleri giderildi; rol renkleri sohbet yazar adlarında da görünür
- v0.2.0: Sunucu davet modalı (arkadaşa DM ile davet, varış kanalı, kopyalanabilir bağlantı) ve bağlantı ayarları (süre, kullanım limiti, geçici üyelik)
- v0.2.1: Sunucu Keşfet sayfası (`/explore`) + Sunucu Ayarları → Keşfet sekmesi, dikey sunucu rayı (altta sabit Keşfet/Oluştur), sürükle-bırak sunucu sıralama (Supabase senkronlu), 100 sunucu limiti, cihaz bazlı Ses ve Cihazlar ayarları (popover + ayar sekmesi)
- v0.2.2: Platform moderasyonu (mesaj bildirme + kategori/alt sebep, yalnızca yetkililere görünen Moderatör Yönetim Paneli, ceza geçmişi, mod ekibi), şeffaf ban sistemi (anında oturum düşürme + `/banned` açıklama ekranı, süreli/kalıcı ban ve sebep kaydı), Ayarlar → Mesaj Bildirilerim (gerçek zamanlı durum takibi), 20 Platform Kuralı, ayrı mikrofon/kulaklık ses kartları ve taşmasız cihaz paneli, büyütülmüş kullanıcı paneli (açılır oklar), akıcı pointer sürükleme animasyonu, yenilenmiş Landing Page ve Azerbaycan/Almanca/Rusça ile beş dilde eksiksiz destek
- v0.2.3: Keşfet iyileştirmeleri ve çeşitli düzeltmeler (ayrıntı için `src/updates.ts`)
- v0.2.4: Grup DM (en fazla 10 kişi), uçtan uca şifreli özel mesajlar, ayrı moderatör paneli sayfası (`/modpanel`), bağlı cihazlar ve oturum iptali, `/gizlilik` sayfası
- v0.2.5: Adımlı ban penceresi, mobil Roller liste-detay düzeni, emoji tepkilerinde delta-only senkron
- v0.2.6: Altı gradyan tema (siyah → kırmızı/sarı/yeşil/mavi/pembe/mor) + yılbaşı karı, `/privacy-policy` ve iletişim bilgileri, ilk-kurulum izin bilgilendirmesi + Ayarlar → İzinler, otomatik susturmalı gecikmeli mikrofon loopback testi, Web Push ile arka plan bildirimleri, Tauri v2 Android APK (`com.vyraraofficial.vyrara`, Rust turuncusu ikon)

## Temalar, kar ve izinler (v0.2.6)

- **Temalar:** Ayarlar → Görünüm'de 8 seçenek: Koyu, Açık ve altı gradyan tema (Kırmızı, Sarı, Yeşil, Mavi, Pembe, Mor). Gradyan yalnızca zemin katmanındadır (`--bg-gradient`); `background-attachment: fixed` kullanılmaz, mobil scroll performansı korunur.
- **Kar yağışı:** Aralık–Ocak döneminde varsayılan açık canvas katmanı; Ayarlar → Görünüm'den kapatılır. Hareket azaltma etkinken başlamaz.
- **İzinler:** İlk bilgilendirme ekranı yalnız ilgili tetikleyicide (mikrofon testi, bildirim isteği) açılır; "Bir daha gösterme" kalıcı kapatır. Tüm izinler Ayarlar → İzinler'den yönetilir.
- **Web Push:** Bildirim izni verilirse abonelik `push_subscriptions` tablosuna (RLS: yalnız sahibi) yazılır; `notifications` INSERT'i Database Webhook ile `push-notifications` Edge Function'ına gider ve Web Push gönderilir. Kurulum: `npx web-push generate-vapid-keys` → public key `VITE_VAPID_PUBLIC_KEY`; Edge secret'ları `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:vyrara.app@gmail.com`, `PUSH_WEBHOOK_SECRET`; fonksiyon `supabase functions deploy push-notifications --no-verify-jwt`; Dashboard → Database → Webhooks'ta INSERT webhook'u bu fonksiyona `x-vyrara-webhook-secret` başlığıyla bağlanır.

## Mobil (Tauri v2 Android)

Varsayılan derleme yolu GitHub Actions'tır (aşağıdaki CI/CD bölümü). Yerel derleme isteğe bağlıdır.

Gereksinim (yerel): Rust (android target'ları), JDK 21, Android SDK (`ANDROID_HOME`) + NDK 27.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12.1'
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm.cmd run android:build
```

- Paket: `com.vyraraofficial.vyrara`; sürüm `src-tauri/tauri.conf.json` + `gen/android/app/tauri.properties` (autogenerated — dokunulmaz; 0.2.6'da versionCode 2006, `build.gradle.kts` bu dosyadan okur).
- İkon: `python scripts/generate-android-icons.py` (Rust `#F74C00`) → `npx tauri icon src-tauri/icons/icon.png`.
- İmzalama: keystore repo dışında tutulur; `src-tauri/gen/android/keystore.properties` (gitignore'lu) doldurulur. Doğrulama: `apksigner verify --print-certs` ve `aapt dump badging` (paket + sürüm).
- APK çıktısı: `src-tauri/gen/android/app/build/outputs/apk/universal/release/`. Cihaza kurulum için bilinmeyen kaynaklara izin gerekir.

## CI/CD (GitHub Actions)

Android APK ve Windows kurulumları yerel makinede derlenmez; **`.github/workflows/release-vyrara.yml`** hepsini GitHub runner'larında kurar, doğrular ve tek GitHub Release'e `SHA256SUMS.txt` ile birlikte yükler.

- **Tetikleyiciler:** `v*` tag push'u veya **Actions → Release Vyrara → Run workflow** (`tag`, `draft`, `prerelease` girdileri). Önerilen ilk koşu: draft release.
  ```bash
  gh workflow run release-vyrara.yml --field tag=v0.2.7 --field draft=true
  ```
- **Job'lar:** `verify-web` (sürüm zinciri + `tsc` + `lint` + web build — kapı) → paralel `android` (universal APK, `apksigner` + `aapt` doğrulamalı), `windows-x64`, `windows-x86` (NSIS) → `publish` (checksum + CHANGELOG'dan sürüm notu; yalnızca hedef release'i oluşturur/günceller, diğer release'lere dokunmaz).
- **Artefaktlar:** `Vyrara-vX.Y.Z.apk`, `Vyrara-vX.Y.Z-windows-x64-setup.exe`, `Vyrara-vX.Y.Z-windows-x86-setup.exe`, `SHA256SUMS.txt`.
- **İzinler:** Varsayılan `contents: read`; yalnızca `publish` job'ında `contents: write`.

**Gerekli GitHub Secrets** (repo → Settings → Secrets and variables → Actions). Yoksa Android APK imzasız üretilir ve job uyarı basar (kurulamaz; secret ekleyip yeniden koşulmalı):

| Secret | Açıklama |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | İmzalama `.jks` dosyasının base64 hali (`base64 -w0 keystore.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore parolası |
| `ANDROID_KEY_ALIAS` | Key alias |
| `ANDROID_KEY_PASSWORD` | Key parolası |

## Kurulum

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
```

`.env.local` içini Supabase proje bilgilerinle doldur:

```env
VITE_SUPABASE_URL=https://<proje>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

> Anon key herkese açıktır, sır değildir. Güvenliği Supabase'deki **RLS** politikaları sağlar.

`.env.local` yalnızca yerel geliştirme içindir ve `.gitignore` sayesinde git'e girmez. Vercel build'inde env tanımlı değilse uygulama `src/lib/supabase.ts` içindeki public proje URL'i + publishable anon key varsayılanıyla çalışır; `.env.production` dosyası da commit edilir. Gerçek anahtar kullanmak istersen Vercel'de **Project Settings → Environment Variables** ile override edebilirsin.

```bash
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır.

`supabase/schema.sql` artık `friend_requests`, `friendships`, `dm_channels`, `dm_messages`, `server_invites` ve `channel_categories` tablolarını, ayrıca `channels.category_id` alanını da içeriyor; şemayı Supabase SQL Editor'da uygulamayı unutma. Avatar ve banner yüklemeleri için Supabase Storage'da `avatars` bucket'ını oluşturup erişim politikasını ayarla.

## Script'ler

| Komut             | Açıklama                                  |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Geliştirme sunucusu                       |
| `npm run build`   | Tip kontrolü + üretim derlemesi (`dist/`) |
| `npm run preview` | Üretim derlemesini yerel önizleme         |
| `npm run lint`    | ESLint kontrolü                           |
| `npm run format`  | Prettier ile biçimlendirme                |
| `npm run tauri`   | Tauri CLI (masaüstü)                      |
| `npm run android:build` | Tauri Android APK üretimi (imzalı)  |

## Rotalar

| Rota               | Açıklama               | Erişim                                     |
| ------------------ | ---------------------- | ------------------------------------------ |
| `/login`           | Giriş ekranı           | Misafir                                    |
| `/register`        | Tester başvurusu       | Misafir                                    |
| `/verify-email`    | Doğrulama hatırlatma   | Doğrulanmamış oturum                       |
| `/auth/callback`   | Doğrulama geri dönüşü  | Doğrulama linki                            |
| `/forgot-password` | Şifre sıfırlama isteği | Misafir                                    |
| `/reset-password`  | Yeni şifre belirleme   | Sıfırlama linki                            |
| `/app`             | Uygulama kabuğu        | Doğrulanmış tester                         |
| `/dm`              | Direkt mesajlar        | Doğrulanmış tester                         |
| `/invite/:code`    | Davetle katılım        | Davet bağlantısı olan                      |
| `/privacy-policy`  | Gizlilik Politikası    | Herkese açık                               |
| `/gizlilik`        | Gizlilik (eski adres)  | Herkese açık (uyumluluk)                   |
| `/rules`           | Platform Kuralları     | Herkese açık                               |
| `/changelog`       | Sürüm Geçmişi          | Herkese açık                               |
| `/explore`         | Sunucu Keşfet          | Doğrulanmış tester                         |
| `/modpanel`        | Moderatör Paneli       | Moderatör rolü                             |
| `/banned`          | Ban açıklama ekranı    | Banlı hesap                                |
| `/__preview`       | Bileşen önizleme       | Yalnızca `npm run dev` (production'da yok) |

## Vercel notu

`vercel.json` tüm istekleri `index.html`'e yönlendirir; Vercel önce gerçek dosyaları sunduğu için `/assets/*` ve diğer statik dosyalar bozulmaz. `/login`, `/register`, `/verify-email`, `/auth/callback` gibi rotalar tarayıcıdan doğrudan açıldığında 404 alınmaz.

**SPA 404 notu:** `vercel.json` içinde `cleanUrls` kullanma; `/(.*)` → `/index.html` rewrite yeterli. Deploy sonrası `/login` ve `/register` doğrudan açılmalı; açılmazsa Vercel'de Git entegrasyonunu kontrol edip redeploy tetikle.

## Supabase notu

Şema ve RLS politikaları `supabase/schema.sql` içinde tutulur. Kayıt sonrası Supabase Auth e-posta doğrulaması zorunludur; doğrulama ve şifre sıfırlama e-postaları otomatik gönderilir. Anahtarları asla repo'ya koymayın.

## Teknoloji yığını

React 19.3 · TypeScript 5.9 · Vite 8 · React Router 7 · Supabase JS 2 (Postgres/RLS/Realtime/Edge Functions) · ESLint · Prettier · Vercel · Tauri v2 (Rust) · Web Push (service worker)

## Yol haritası

| Faz | Odak                                                                  |
| --- | --------------------------------------------------------------------- |
| 0   | İskelet, marka, tasarım token'ları                                    |
| 1   | Kimlik doğrulama, tester kapısı, dağıtım                              |
| 2   | Sunucu/kanal yapısı, mobil gezinme, tercihler                         |
| 3   | Mesajlaşma, davetler, arkadaşlar, DM, kategoriler (b0.0.7 · bu sürüm) |
| 4   | Ses/video, medya paylaşımı                                            |
| 5   | Roller, moderasyon, güvenlik                                          |
| 6   | Performans, gözlemlenebilirlik, genel yayın                           |

## Ekip

| Ajan  | Rolü                              |
| ----- | --------------------------------- |
| Kai   | Ürün yönü ve mimari kararlar      |
| Nova  | Arayüz, tasarım sistemi, frontend |
| Rex   | Backend, veri modeli, Supabase    |
| Echo  | Test, inceleme, dokümantasyon     |
| Pulse | DevOps, yayın ve sürüm disiplini  |

## Lisans

Vyrara, GNU Affero General Public License v3.0 (AGPL-3.0) ile lisanslıdır. Tam metin için [`LICENSE`](LICENSE) dosyasına bakın.
