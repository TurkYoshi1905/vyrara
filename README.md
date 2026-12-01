```
 __   __      _
 \ \ / /_   _| |__   ___ _ __ __ _ _ __ ___
  \ V /| | | | '_ \ / _ \ '__/ _` | '__/ _ \
   | | | |_| | | | |  __/ | | (_| | | |  __/
   |_|  \__,_|_| |_|\___|_|  \__,_|_|  \___|
```

# Vyrara — _Where the energy gathers._

**Beta b0.0.6 · 30.11.2026 · Vyrara Labs**

## Nedir?

Vyrara, Discord ruhunu sıfırdan kuran, gerçek zamanlı bir topluluk sohbet uygulamasıdır. Kapalı beta tester akışıyla açılır: kayıt olursun, onay beklersin, sonra içeri girersin. Koyu zemin, elektrik mavisi `#3B82F6` ve asit yeşili `#B6FF3D` — mor yok, gürültü yok.

## Faz 1, 2 ve 3'te ne var?

- E-posta/şifre ile giriş ve dört alanlı kayıt (görünen ad, kullanıcı adı, e-posta, şifre)
- Supabase oturum yönetimi ve rota korumaları
- Onay bekleyen tester'lar için bekleme ekranı; onaylı kullanıcı için uygulama kabuğu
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
- Son kullanılan kanal ve sunucu hatırlanıyor; F5'te waiting'e gereksiz sıçrama yok
- Discord tarzı kategori oluşturma
- Kategori altında `+` butonuyla kanal açma
- Kanal ve kategori işlemleri için modal
- Kategori düzenleme ve silme
- Sunucu silme: sunucu adını yazarak onay
- Discord tarzı kullanıcı paneli ve aranabilir üye listesi
- Kanal panelindeki gereksiz üst boşluk giderildi
- Vyrara logosundan DM sayfası: üç kolonlu düzen — solda her zaman görünür sunucu rayı, ortada DM/arkadaş listesi, sağda sohbet; arkadaş ekleme satır içinde, sunucuya tıklayınca sunucuya dönüş
- Bilgisayardan avatar/banner yükleme (Supabase Storage `avatars` bucket'ı)
- Realtime odaklı veri akışı: polling yok, istek yalnızca gerektiğinde
- Siyah/Beyaz tema; Türkçe/İngilizce dil seçimi renkli bayraklarla, yerel kayıtlı
- Discord hissi mesaj listesi; üye listesinden gelişmiş profil modalı
- Üye listesi dört duruma göre gruplanıyor (ÇEVRİMİÇİ / BOŞTA / RAHATSIZ ETME / GÖRÜNMEZ)
- İki satırlık kullanıcı paneli; durum rozeti avatarın dışında
- Mesaj listesi ve arka planda hover, gruplama, kendi mesajı vurgusu; DM arayüzü cilalandı
- Avatar/banner 17:6 ve 1:1 merkez kırpmayla WebP olarak kaydediliyor
- Sekme arka plan kaynaklı yenilenme sorunu giderildi; TR/EN ve tema tercihleri yenilemede korunuyor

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

## Rotalar

| Rota            | Açıklama            | Erişim                                     |
| --------------- | ------------------- | ------------------------------------------ |
| `/login`        | Giriş ekranı        | Misafir                                    |
| `/register`     | Tester başvurusu    | Misafir                                    |
| `/waiting`      | Onay bekleme ekranı | Oturum açık                                |
| `/app`          | Uygulama kabuğu     | Onaylı tester                              |
| `/dm`           | Direkt mesajlar     | Onaylı tester                              |
| `/invite/:code` | Davetle katılım     | Davet bağlantısı olan                      |
| `/__preview`    | Bileşen önizleme    | Yalnızca `npm run dev` (production'da yok) |

## Vercel notu

`vercel.json` tüm istekleri `index.html`'e yönlendirir; Vercel önce gerçek dosyaları sunduğu için `/assets/*` ve diğer statik dosyalar bozulmaz. `/login`, `/register`, `/waiting` gibi rotalar tarayıcıdan doğrudan açıldığında 404 alınmaz.

**SPA 404 notu:** `vercel.json` içinde `cleanUrls` kullanma; `/(.*)` → `/index.html` rewrite yeterli. Deploy sonrası `/login` ve `/register` doğrudan açılmalı; açılmazsa Vercel'de Git entegrasyonunu kontrol edip redeploy tetikle.

## Supabase notu

Şema ve RLS politikaları `supabase/schema.sql` içinde tutulur. Yeni kullanıcı `tester_approved` kolonu işaretlenene kadar `/waiting` ekranında kalır; tester onayı manuel yapılır. Anahtarları asla repo'ya koymayın.

## Teknoloji yığını

React 19.3 · TypeScript 5.9 · Vite 8 · React Router 7 · Supabase JS 2 · ESLint · Prettier · Vercel

## Yol haritası

| Faz | Odak                                                                  |
| --- | --------------------------------------------------------------------- |
| 0   | İskelet, marka, tasarım token'ları                                    |
| 1   | Kimlik doğrulama, tester kapısı, dağıtım                              |
| 2   | Sunucu/kanal yapısı, mobil gezinme, tercihler                         |
| 3   | Mesajlaşma, davetler, arkadaşlar, DM, kategoriler (b0.0.6 · bu sürüm) |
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
