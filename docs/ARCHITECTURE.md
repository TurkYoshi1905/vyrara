# Vyrara Mimari Notu

> Kai — Baş Mimari. Önce temel, sonra hız.
> Durum: Faz 0–4 teslim, b0.0.6 cila paketi yayında. Beta b0.0.6 (30.11.2026). Vyrara Labs. Slogan: _Where the energy gathers._
> Karar kaydı: b0.0.6 (30.11.2026) — arka plan sekmesi sıçramasının kök nedeni ve çözümü §8'de; DM düzeninin üç kolon kontratı §5'te. Yayın sürümü b0.0.6; sürüm dosyaları Pulse'da, dokunulmadı.
> `b0.1.0` diye bir sürüm yok. Kaynak `src/version.ts`, değişiklik kaydı `src/updates.ts`, duyuru `README.md`.
> Sürüm tek kaynak: `src/version.ts` → `src/updates.ts` → `README.md` → `package.json` / `package-lock.json`, hepsi b0.0.6 (npm meta `0.0.6-beta`).
> Yayın tarihi `src/version.ts` içindeki `RELEASE_DATE = '2026-11-30'` değerinden okunur; dokümanlarda takvim tarihi tahmin edilmez.

Bu dosya kararları ve sınırları kaydeder. Kütüphane tanıtımı değil; neden böyle olduğunu ve nerede kırılacağını yazar.

---

## 1. Yığın

| Katman    | Seçim                                          | Not                                                                                                                                                                                                                     |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI        | React 19.3 + TypeScript 5.9                    | `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` açık. `any` yok, kaçış yok.                                                                                                              |
| Build     | Vite 8 + `@vitejs/plugin-react` 6              | `@` alias'ı `src`'e bakar (hem `tsconfig.paths` hem `vite.resolve`).                                                                                                                                                    |
| Router    | react-router-dom 7                             | `BrowserRouter`, layout route + `<Outlet />` deseni.                                                                                                                                                                    |
| Backend   | `@supabase/supabase-js` 2.119                  | Auth + Postgres + Realtime (`messages`, `dm_messages`, `friend_requests`, `profiles` publication'da) + Storage (`avatars` bucket).                                                                                      |
| Stil      | Düz CSS + CSS custom properties                | `tokens.css` tek doğruluk kaynağı; koyu varsayılan, `:root[data-theme='light']` açık tema. `workspace.css` ve `overlay.css` alan stilleri. Font Awesome CDN.                                                            |
| i18n      | Yerel `as const` sözlükler                     | `src/i18n/{tr,en}.ts` düz noktalı anahtarlar; `TranslationKey = keyof typeof tr` ile tek kontrat. Çalışma zamanı kütüphanesi yok, `any` yok.                                                                            |
| Depolama  | Supabase Storage + imzasız public URL          | `avatars` bucket'ı herkese okunur, yazma yalnızca `auth.uid()` klasörüne RLS ile açık. 5 MB/MIME sınırı istemcide ve bucket'ta.                                                                                         |
| Dağıtım   | Vercel                                         | `vercel.json`: `framework: vite`, `/(.*)` → `/index.html`, `buildCommand` / `outputDirectory`, git `deploymentEnabled.main: true`. `cleanUrls` kaldırıldı; rewrite'ı bozup `/login` ve `/register`'ı 404'e düşürüyordu. |
| Lisans    | AGPL-3.0                                       | `LICENSE` dosyası kökünde; kaynak özel değil, koşullu açık.                                                                                                                                                             |
| Doğrulama | `npm run build` = `tsc --noEmit && vite build` | Tip hatası build'i düşürür. Bu kasıtlı.                                                                                                                                                                                 |

Renkler: koyu zemin (`#0B0E12`), elektrik mavisi `#3B82F6`, asit yeşili `#B6FF3D`. Mor yok, gradient-marketing yok. İnsan yazdığı gibi yazıyoruz: kısa, iddialı, net.

---

## 2. Klasör yapısı (gerçek dosyalar)

```
Vyrara Sohbet Topluluk Web Uygulaması/
├── index.html · package.json · package-lock.json
├── tsconfig.json · vite.config.ts · eslint.config.js · vercel.json · LICENSE
├── .env.example · README.md
├── public/
│   └── favicon.svg
├── supabase/
│   ├── schema.sql             # tablolar, trigger'lar, RLS policy'leri, realtime publication
│   └── README.md              # şema ve RLS çalışma notları
├── docs/
│   ├── ARCHITECTURE.md        # bu dosya (Kai)
│   ├── AGENTS.md              # ajan sahipliği (Kai)
│   ├── DESIGN-SYSTEM.md       # tasarım sistemi (Nova)
│   └── QA-REPORT.md           # test raporu (Echo)
└── src/
    ├── main.tsx · App.tsx (tercih bootstrap'i modül seviyesinde) · vite-env.d.ts
    ├── version.ts             # APP_VERSION = b0.0.5, PHASE, RELEASE_DATE = 2026-11-29
    ├── updates.ts             # b0.0.5 kaydı üstte, ardından b0.0.4 / b0.0.3 / b0.0.2 / b0.0.1
    ├── types/                 # profile.ts · database.ts · workspace.ts · message.ts · server-settings.ts (paylaşımlı)
    ├── context/               # auth-context.ts · AuthProvider.tsx (hydrate + profiles Realtime)
    ├── i18n/                  # tr.ts · en.ts · index.ts — düz anahtarlı çift dilli sözlük sözleşmesi (Kai)
    ├── hooks/                 # useI18n.ts — dil state'i, <html lang>; dil okuma/anahtar preferences'tan (Kai)
    ├── lib/                   # preferences.ts (Kai: tek seferlik bootstrap) · supabase.ts · error-message.ts · workspace.ts · messages.ts · status.ts · social.ts · server-settings.ts · storage.ts (paylaşımlı)
    ├── routes/guards.tsx      # LoadingGate, RequireSession, RequireApproval, GuestOnly
    ├── components/
    │   ├── BrandMark.tsx
    │   ├── app/               # ServerRail · ChannelSidebar · ChatPanel · EmojiPicker · MemberList · MobileNav · CreateServerModal · CreateChannelModal · DeleteServerModal · ServerSettingsModal · ProfileModal · FriendsModal · DmModal · DM sayfası (3 kolon: ray / liste / sohbet)
    │   ├── settings/          # SettingsModal.tsx (tema, dil, yükleme)
    │   └── ui/                # Overlay.tsx (portal, blur, focus trap) · AvatarUpload.tsx
    ├── pages/                 # LoginPage · RegisterPage · WaitingPage · AppShell · InvitePage · NotFoundPage · DevPreviewPage · DM ekranı
    └── styles/                # tokens (dark + light) · global · auth · waiting · shell · workspace · overlay
```

`supabase/seed.sql` kaldırıldı. `loadWorkspace()` yalnızca Supabase'den okur; veri yoksa boş ekran ve açıklayıcı metin gelir, "ÖRNEK VERİ" rozeti yok. `Workspace.isDemo` alanı tipten ve üretim kodundan tamamen kaldırıldı. `package.json` ve `package-lock.json` artık `0.0.5-beta`; `src/version.ts` ile eşit.

### Supabase MCP kurulumu

Supabase MCP OAuth ile bağlandı. `supabase/schema.sql` içeriği `apply_migration` aracıyla uygulandı, yanıt `{"success":true}`. İlk `list_tables` doğrulaması: `public.profiles`, `servers`, `server_members`, `channels`, `messages`, `reactions` — altısı da `rls_enabled: true`, 0 satır. Proje URL'i ve anon anahtarı `get_project_url` / `get_publishable_keys` ile alınıp `.env.local` dosyasına yazıldı; dosya git tarafından yok sayılıyor, depoya girmez.

b0.0.3 şeması `server_invites`, `friend_requests`, `friendships`, `dm_channels`, `dm_messages` tablolarını ve sunucu/kanal/üyeliğe yeni RLS policy'lerini ekledi; `profiles` artık `bio` ve `banner_url` kolonlarını taşıyor. b0.0.4'te `channel_categories` tablosu ve `channels.category_id` kolonu yine MCP `apply_migration` ile eklendi; RLS okumayı `authenticated`'a açıyor, yazmayı owner/admin ile sınırlıyor. b0.0.5'te `avatars` storage bucket'ı ve `storage.objects` RLS policy'leri eklendi; `profiles` tablosu realtime publication'a alındı.

Canlı tarayıcı kontrolünde `/login` açıldığında "Supabase bağlantısı henüz yok" bandı çıkmıyor, submit aktif. Yanlış kimlikle girişte gerçek Supabase 400 yanıtı dönüyor ve `errorMessage()` bunu kullanıcıya "E-posta veya şifre yanlış." olarak gösteriyor. Geçici QA kullanıcısı GOTrue ile uyumlu olmadığı için SQL ile silindi; `auth.users` şu an 0 satır. Kayıt akışı henüz son kullanıcı tarafından denenmedi.

---

## 3. Auth akışı (metin diyagramı)

```
KAYIT  /register
  form -> signUp({displayName, username, email, password})
       -> doğrula: görünen ad 2-40 karakter (Unicode)
                   kullanıcı adı /^[a-z0-9_]{3,20}$/
                   şifre >= 8 karakter
       -> profiles SELECT id WHERE username = handle (maybeSingle)
       -> auth.signUp({email, password, options.data:{display_name, username}})
       -> DB trigger: auth.users -> profiles satırı (tester_approved = false)
       -> dönüş: { emailConfirmationRequired: !data.session }
          ├─ e-posta onayı AÇIK: oturum yok -> "E-postanı doğrula." ekranı
          └─ e-posta onayı KAPALI: oturum var -> readProfile -> /waiting

GİRİŞ  /login
  form -> signIn(email, password) -> auth.signInWithPassword
       -> onAuthStateChange -> session set -> readProfile
       -> navigate('/app', {replace:true})
       -> RequireApproval karar verir: onaylı -> /app, değil -> /waiting

BAŞLANGIÇ  main.tsx
  AuthProvider mount
       -> .env.local dolu (MCP ile yazıldı): getSession() -> hydrate(session)
       -> hydrate(): session + profil birlikte çözülünce loading=false
       -> b0.0.6: lastHydratedIdRef aynı kullanıcıda profili yeniden okumaz; devam eden ilk okuma beklenir, loading kapanır
       -> hydrationRef ile yarış kontrolü; eski çözüm yeni state'i bastırmaz
       -> TOKEN_REFRESHED / USER_UPDATED loading'i açmaz, profili sessizce yeniler
       -> fallback: env eksikse loading=false, uyarı bandı, formlar devre dışı
       -> loading=false -> guard'lar karar verir; F5 / arka plan sekmesinde /waiting sıçraması yok

ONAY GEÇİŞİ  /waiting  (b0.0.5: polling kaldırıldı)
  AuthProvider: supabase.channel('vyrara-profile:<uid>')
       .on('postgres_changes', UPDATE, profiles, id=eq.<uid>) -> readProfile(uid)
       -> tester_approved true ise /app (replace)
       -> profil bio/durum/avatar değişiklikleri de aynı abonelikle düşer
  "Durumu yenile" düğmesi hâlâ manuel refreshProfile() çağırır; zamanlayıcı yok.
  RequireApproval: profil state'i Realtime ile güncellenir; bayrak false olursa /waiting
  -> oturum açık kalır, kapı kapanır; unmount'ta removeChannel()
```

Kritik nokta: oturum varlığı ile onay ayrı şeyler. `session` kapıyı açar, `tester_approved` içeri girmeyi belirler.

---

## 4. Route koruma mantığı

`src/App.tsx` tek yönlendirme tablosu. `/` doğrudan `/app`'e gider; son kararı guard verir. `/__preview` yalnızca `import.meta.env.DEV` altında açılır, üretim derlemesinde yok.

| Guard             | `loading === true` | Reddetme koşulu                               | Korunan yollar        |
| ----------------- | ------------------ | --------------------------------------------- | --------------------- |
| `GuestOnly`       | `LoadingGate`      | `session` varsa → `/app`                      | `/login`, `/register` |
| `RequireSession`  | `LoadingGate`      | `session` yoksa → `/login`                    | `/waiting`            |
| `RequireApproval` | `LoadingGate`      | yoksa → `/login`, onaylı değilse → `/waiting` | `/app`, `/app/*`      |

Üç guard da aynı `LoadingGate`'i gösterir. Karar hep `loading` bittikten sonra verilir; aksi halde ilk render'da oturum `null` görünüp gereksiz `/login` sıçraması olur.

Onay bekleyen kullanıcı `/login`'e giderse `GuestOnly` → `/app`, `RequireApproval` → `/waiting` zinciri oluşur. Sonuç stabil, iki sıçrama kirli; Faz 5'te tek karar noktasına indirilecek. Aktif kanal bugün `AppShell` state'inde tutuluyor; `/app/*` alt route'u için nested `<Outlet />` Faz 5'te ele alınacak.

---

## 5. Veri akışı: oturum, çalışma alanı, mesajlar

```
auth.signIn / signUp / onAuthStateChange
        │
        ▼
   session state ──► refreshProfile() ──► profiles SELECT ──► profile state
        │                                                         │
        └──────────────► useMemo(AuthContextValue) ◄──────────────┘
                                  │
                                  ▼
                          useAuth() → guards · pages · AppShell
```

`AuthContextValue`: `session`, `user`, `profile`, `loading`, `isApproved`, `configured`, `signIn`, `signUp`, `signOut`, `refreshProfile`. `signUp` `{ emailConfirmationRequired }` döndürür. `useAuth()` context yoksa hata fırlatır.

**Çalışma alanı.** `loadWorkspace(userId)` beş sorguyu `Promise.all` ile atar: `servers`, `channels` (`category_id` dahil), `profiles` (ilk 60 üye), `server_members` (roller) ve `channel_categories`. Sonuç `Workspace` state'ine girer; `AppShell` kanalları ve kategorileri aktif sunucuya göre filtreler, `ServerRail`, `ChannelSidebar`, `MemberList`, `ChatPanel`'e dağılır. Son seçilen sunucu/kanal `vyrara.server.<uid>` ve `vyrara.channel.<uid>.<sid>` anahtarlarıyla `localStorage`'da tutulur; geçersiz kayıt ilk sunucuya/ilk metin kanalına düşer. Bağlantı var, tablolar boşsa kanalsız ekranda "Kanal seçilmedi.", kanallı ama mesajsız ekranda "Bu kanal henüz sessiz. İlk mesajı sen at." görünür. Sorgu hatası ya da env yoksa boş workspace döner, hata loglanır. Sahte veri yok, suskunluk yok.

**Sunucu oluşturma.** Tek giriş noktası sol raydaki `+` ikonu: `CreateServerModal` → `createServer(name, userId)` → `servers` INSERT + iki varsayılan kanal: yazılı `genel` ve sesli `genel-ses`. Kanal panelinde "Yeni sunucu" yazısı kaldırıldı. Supabase bağlantısı veya `ownerId` yoksa fonksiyon hata fırlatır; DB yazımı olmaz.

**Kategoriler.** `ChannelCategory` ve `Workspace.categories` tipte; kanal artık `category_id` taşır. `ChannelSidebar` kategori başlığını daraltıp genişletir, başlıktaki `+` o kategoriye kanal açar ve `presetCategoryId` modalı besler. `CreateChannelModal` "Kanal" / "Kategori" sekmeleriyle yazılı/sesli kanal ya da kategori oluşturur; seçilen kategori `createChannel()` çağrısına gider. Sunucu Ayarları → Kanallar sekmesinde kategori düzenleme ve silme de var. Yazma yalnızca `owner` / `admin`.

**Sunucu silme.** Sunucu Ayarları → Genel → "Tehlikeli Bölge": `DeleteServerModal` sunucu adının birebir yazılmasını ister, `deleteServer(id)` Supabase'e gider. DB cascade ile kanallar, mesajlar, üyelikler ve davetler silinir. Kategori silme `channels.category_id`'yi `null`'a çeker; kanallar kategorisiz kalır, silinmez.

**Mesajlar.** `loadMessages(channelId)` son 200 satırı okur. `sendMessage()` boşluğu temizler, 4000 karakter sınırını korur, `messages` tablosuna yazar. `subscribeToMessages()` `postgres_changes` INSERT olayını `channel_id` filtresiyle dinler; `ChatPanel` gelen mesajı `id` ile dedupe eder, Enter ile gönderir, yeni mesajda alta kaydırır, hata bandında `errorMessage()` çıktısını gösterir. Ses kanalında composer kapalıdır. `CANLI` rozeti yalnızca yapılandırılmış bağlantı ve aktif abonelikte görünür. b0.0.5'te mesaj listesi Discord hissine kavuştu: aynı yazarın art arda gelen mesajları gruplanır, hover davranışı sadeleşir, kanal panelindeki üst boşluk kalkar ve mesajlar panelin tepesine oturur. Estetik kurallar `docs/DESIGN-SYSTEM.md` §10'da.

**Ayarlar.** `SettingsModal` tam ekran değil; `Overlay` arka planı blur'lar, portal + `role="dialog"` + `aria-modal` + focus trap + Escape + scroll lock. Beş sekme: Hesap, Profil, Görünüm, Güvenlik, Hakkında. Hakkında'da GitHub bağlantısı yok; sürüm bilgisi `VERSION_LABEL`'den gelir. Görünen ad/durum Supabase'e, yoğunluk/hareket tercihi `localStorage`'a yazılır. b0.0.5 ile Görünüm sekmesi Koyu/Açık tema seçimini, Hesap sekmesi TR/EN dil seçimini, Profil sekmesi dosya yüklemeyi taşır. Tema ve dil tercihleri tarayıcıda kalır; hiçbiri sunucu profiline yazılmaz.

**Sunucu yönetimi ve davet.** Sunucu adı dropdown'u "Üye Davet Et" ve "Sunucu Ayarları" seçeneklerini açar; ikincisi yalnızca `owner` / `admin` içindir. `ServerSettingsModal` dört sekme çalıştırır: Genel, Kanallar, Üyeler, Roller. Yazma işleri `src/lib/server-settings.ts` üzerinden Supabase'e gider. Davet kodu 10 haneli alnum (`createInvite()`), link `https://vyrara.vercel.app/invite/<code>` biçiminde panoya kopyalanır. `/invite/:code` kodu doğrular; oturum yoksa `?next=` ile girişe yollar, giriş sonrası davete döner ve `server_members` insert ile katılım tamamlanır. Sunucu ikonları yuvarlak; kalan kutular keskin.

**Arkadaşlar ve DM.** `src/lib/social.ts` kullanıcı adıyla istek gönderme, kabul/red, `friendships` / `dm_channels` upsert, DM okuma-yazma ve `dm_messages` INSERT aboneliğini yönetir. `FriendsModal` ve `DmModal` arayüzü kanal mesajlarıyla aynı 4000 karakter sınırını ve 200 satır okuma limitini kullanır.

**DM sayfası (b0.0.5).** Vyrara logosuna tıklamak artık DM ekranını açar: arkadaş listesi, bekleyen istekler ve sohbet aynı yüzeyde durur. Arka planda yine `dm_channels` / `dm_messages` ve `dm_messages` INSERT aboneliği çalışır; yeni sayfa yeni bir veri katmanı getirmez. Kanal sohbeti ile aynı gönderim/okuma sınırları geçerlidir; mobil alt gezinmede "Arkadaşlar" sekmesi bu yüzeye açılır.

**DM düzeni — üç kolon (b0.0.6 cilası).** DM ekranı üç kolona oturur: sol sunucu rayı **her zaman görünür**, orta DM/liste paneli, sağ sohbet. Ray kanal görünümündeki bileşendir; bir sunucu seçmek `/app`'e yönlendirir ve seçim `vyrara.server.<uid>` localStorage anahtarına yazılır — `AppShell` bu kaydı ilk sunucu olarak okur. Profil modalından DM'ye gidiş `/dm?user=<kullanıcı>` ile kurulur; `?user=` hedef kullanıcıyı seçer ve sohbeti açar, akış korunur. Veri katmanı değişmez: `dm_channels`, `dm_messages` ve INSERT aboneliği aynıdır; 4000 karakter / 200 satır sınırları kanal sohbetiyle eşittir. Sürüm b0.0.6 sabit; bu bir cila kaydıdır.

**Arkadaş ekleme (b0.0.6 cilası).** "Arkadaş Ekle" ayrı sekmeler yerine liste panelinde açılan **inline** panel ile çalışır: kullanıcı adı yazılır, istek `src/lib/social.ts` üzerinden gönderilir. Gelen istekler aynı listede satır içinde durur; kabul/ret düğmeleri satırın kendisindedir, modal veya ek sekme yoktur. Kabul `friendships` + `dm_channels` upsert'ini tetikler, ret isteği kaldırır. İstemci kontrolü UX içindir; güvenlik Rex'in RLS policy'lerindedir.

**Görsel ayrım ve `data-view` (b0.0.6 cilası).** Kişiler daire avatar, sunucular squircle rozet olarak gösterilir; ayrım tipografiye ihtiyaç bırakmaz. Kök elemana `data-view="dm" | "server"` yazılır: `dm` üç kolonlu DM düzenini, `server` kanal görünümünü seçer. Mobilde tek panel görünür, ray alt gezinme/drawer'a düşer; sunucu seçimi `/app`'e döndüğünde görünüm `server`'a geçer. Kontrat Kai'de, stiller Nova'da; sahiplik zinciri `docs/AGENTS.md`'de.

**Dosya yükleme / Storage (b0.0.5).** `src/lib/storage.ts` imajı doğrular (JPG/PNG/WEBP/GIF, en fazla 5 MB = `MAX_IMAGE_BYTES`) ve `avatars` bucket'ına `<userId>/<prefix>-<timestamp>.<ext>` yoluna yazar; `getPublicUrl()` ile dönen URL `profiles.avatar_url` ya da `profiles.banner_url` alanına kaydedilir. Bucket public okunur; `storage.objects` RLS insert/update/delete'i yalnızca klasörü `auth.uid()` olan kullanıcıya açar. `AvatarUpload` bileşeni önizleme, hata ve yükleniyor durumunu gösterir; yükleme hatası `errorMessage()` ile kullanıcıya düşer. İstemci doğrulaması UX içindir, güvenlik RLS'tedir.

**Tema (b0.0.5).** Varsayılan koyu tema `:root` token'larıdır; açık tema `:root[data-theme='light']` bloğuyla aynı token isimlerini tersine çevirir (beyaz zemin, koyu mürekkep, koyulaştırılmış asit yeşili). Bileşenler hex görmez; yalnızca token kullanır. Tercih tarayıcıda tutulur ve b0.0.6'dan beri `initPreferences()` ile React'ten önce bir kez kök elemana `data-theme` olarak uygulanır. Mor ve çok renkli gradyan yasak kuralı iki temada da geçerlidir.

**Dil (b0.0.5).** `src/i18n/tr.ts` ve `en.ts` düz noktalı anahtarlarla (`auth.email`, `chat.live`, …) `as const` sözlüklerdir; 108 anahtar iki dilde de birebir aynıdır. `en.ts` `satisfies Record<keyof typeof tr, string>` ile eksik anahtarı derlemede yakalar. `src/i18n/index.ts` `dictionaries`, `Language = 'tr' | 'en'` ve `TranslationKey = keyof typeof tr` dışa verir. `useI18n()` dil state'ini `vyrara.language` anahtarından okur (varsayılan `tr`), değişince `document.documentElement.lang`'i ve localStorage'ı günceller; `t(key)` tipi garantili string döndürür. Arayüz metni bileşenlerde gömülmez; yeni metin önce sözlüğe girer. b0.0.6: dil okuma ve `vyrara.language` anahtarı `src/lib/preferences.ts` içinde; `apply()` yalnızca değer değiştiğinde listener tetikler, `App.tsx` artık `useI18n()` aboneliği kurmaz.

**Profil.** `ProfileModal` bio (160 karakter), `banner_url`, `avatar_url` ve durum alanlarını yazar, solda canlı önizleme gösterir. `username` salt-okunur; değişikliği kayıt akışı belirler. b0.0.5'te üye listesinden bir üyeye tıklamak bu modalı açar; avatar/banner alanları Storage yüklemesiyle beslenir.

**RLS.** `schema.sql`: mesajlar select `authenticated`, insert/update/delete yalnızca `author_id = auth.uid()`. b0.0.3 ile `servers` update/delete, `server_members` update, `channels` write, arkadaş/DM ve davet policy'leri eklendi; davet select anon'a açık. b0.0.4'te `channel_categories_select_all` okumayı authenticated'a açıyor; insert/update/delete yalnızca ilgili sunucunun owner/admin üyeliğiyle geçiyor. Tepki policy'leri hazır ama UI yok. Anon key sır değildir; kapıyı RLS kapatır. `messages`, `dm_messages`, `friend_requests` ve b0.0.5 ile `profiles` realtime publication'da; `profiles` UPDATE olayı onay/durum/profil değişikliklerini anında taşır. Storage tarafında `avatars_public_read` okumayı açar, `avatars_owner_insert/update/delete` yazmayı `<uid>/` klasörüyle sınırlar.

---

## 6. Faz durumu ve sonraki adımlar

| Faz | Durum  | Odak                                                                                       |
| --- | ------ | ------------------------------------------------------------------------------------------ |
| 0   | Tamam  | İskelet, marka, tasarım token'ları                                                         |
| 1   | Tamam  | Auth, tester kapısı, SPA yönlendirmesi                                                     |
| 2   | Tamam  | App Shell, kanal navigasyonu, mobil gezinme, SettingsModal                                 |
| 3   | Tamam  | Canlı sohbet, mesaj gönderme, emoji, Realtime                                              |
| 4   | Tamam  | Arkadaşlar/DM, davet, sunucu ayarları, kategori sistemi                                    |
| 5   | Kısmen | b0.0.5 cila: token temizliği, 44px hit alanları, mesaj listesi, tema/dil; chunk bölme açık |
| 6   | Açık   | Gerçek cihaz + DM/Realtime ölçümü, Vercel yayını                                           |

**Faz 3 ne teslim etti.** `messages` tablosuna gerçek okuma/yazma, `postgres_changes` aboneliği, 4000 karakter sınırı, Enter ile gönderim, emoji seçici, `CANLI` göstergesi, otomatik scroll ve kullanıcıya dönük hata mesajları. Örnek veri ve `seed.sql` gitti; boşluk artık dürüstçe boş görünüyor.

**Faz 4 ne teslim etti.** Arkadaş isteği/kabul, DM modalı ve Realtime aboneliği, davet kodu ve `/invite/:code` sayfası, sunucu ayarları, gelişmiş profil ve kalıcı sunucu/kanal seçimi. b0.0.4 ile kategori sistemi, `CreateChannelModal` ve adı yazarak onaylanan sunucu silme eklendi. `/app/*` nested route'u hâlâ açık; presence ve tepki arayüzü bu turda gelmedi.

**b0.0.5 ne teslim etti.** Logo kısayoluyla açılan DM sayfası, avatar/banner Storage yüklemesi, koyu/açık tema, TR/EN dil desteği, polling yerine `profiles` Realtime'ı, gruplanmış mesaj listesi ve üye listesinden açılan profil modalı. Üye listesi kullanıcı adına göre aranıyor; kanal panelindeki üst boşluk kaldırıldı. Sürüm `src/version.ts` üzerinden b0.0.5, tarih 29.11.2026.

**b0.0.6 ne düzeltti (30.11.2026).** Arka plan sekmesinden dönünce sayfanın yenilenip `/waiting`'e atılması. Tercihler artık React dışında, tek seferlik bootstrap ile DOM'a yazılıyor; `useI18n` gereksiz listener tetiklemiyor; `AuthProvider` aynı kullanıcı id'sinde profili yeniden okumuyor. Kök neden, çözüm ve sahiplik §8'de. DM sayfası da üç kolonlu düzene geçti; `data-view` sözleşmesi §5'te, token/kırılma kuralları `docs/DESIGN-SYSTEM.md` §11'de. Sürüm b0.0.6 değişmedi.

**Faz 5 — Performans ve cila.** Build 500 kB chunk uyarısı bölünmeli; `.channels__item` 36px, `.chat__attach/.chat__send` 4px, `.field__toggle` 6px gibi ikincil hedefler 44px'e çıkmalı. Yönlendirme zinciri tek karar noktasına indirgenir, RLS policy'leri gözden geçirilir.

**Faz 6 — Ölçüm ve yayın.** MCP ile gerçek Supabase şeması uygulandı, URL ve anon key `.env.local`'de; şimdi sıra kullanıcı hesabında. Gerçek tester kaydı/onayı, kanal ve DM mesaj gönderimi son kullanıcı kendi hesabıyla ölçülecek. Gerçek cihaz testi, arka plan sekmesinde DM/arkadaş/profil Realtime aboneliklerinin sağlığı ve Vercel zinciri bu fazda. Polling gecikmesi b0.0.5 ile kalktı; ölçülecek olan artık aboneliğin yeniden bağlanma davranışı. Build metadata ve sürüm bildirimi aynı fazda. Pulse yönetir.

---

## 7. Riskler ve teknik borçlar

1. **`.env.local` dolu, ama kırılgan.** URL ve anon key MCP ile alınıp yerel dosyaya yazıldı; git dosyayı yok sayıyor, depoya girmez. `/login` uyarı bandı göstermiyor, submit aktif; yanlış kimlikte gerçek 400 yanıtı "E-posta veya şifre yanlış." olarak görünüyor. Dosya silinirse eski fallback devrede: boş ekran + devre dışı form. Demo veri geri gelmeyecek — bu ürün kararı.
2. **RLS olmadan veri açık.** Anon key herkese açık. `messages_select_all` authenticated için tüm mesajları okuyor; kanal üyeliği policy'de yok. Yazma `author_id = auth.uid()` ile sınırlı. Faz 5'te sertleştirme.
3. **Tip cast'leri.** `Profile`, `ChatMessage`, `Server`, `Channel` dönüşleri elle cast ediliyor; `createClient<Database>` henüz bağlanmadı. Şema kayarsa sessizce yanlış tip görürüz.
4. **Kullanıcı adı yarışı.** İstemci ön kontrolü TOCTOU'ya açık; `handle_new_user()` çakışmada sekiz haneli sonek ekliyor, kullanıcı hata almadan `@ali_48291035` görüyor.
5. **Realtime bağımlılığı (polling kapandı).** Onay ve profil değişiklikleri artık `profiles` UPDATE olayıyla anında düşer; 8/15 sn interval yok. Abonelik koparsa otomatik yeniden bağlanma veya yedek okuma yok; manuel "Durumu yenile" tek kurtarıcı. b0.0.6 ile sekme dönüşünde yeniden yükleme/sıçrama kaynağı kesildi; Realtime yeniden bağlanma ölçümü hâlâ Faz 6'da.
6. **Tepki arayüzü yok.** `reactions` şemada ve policy'lerde var, UI yok. DM/arkadaş katmanı geldi; Realtime davranışı son kullanıcıyla ölçülmedi, presence de bekliyor.
7. **Mesaj geçmişi sınırlı.** `loadMessages` 200 satır, pagination yok; 201. mesaj ilk açılışta görünmez.
8. **Realtime dayanıklılığı.** Mesajlarda yalnızca INSERT dinleniyor; `edited_at` güncellemeleri canlı yansımaz. b0.0.5'te `profiles` UPDATE aboneliği eklendi; kopma sonrası yeniden abonelik/üstel geri çekilme hâlâ yok.
9. **Paket boyutu.** Vite 500 kB chunk uyarısı duruyor; Faz 5'te bölme gerekli.
10. **İkincil dokunma hedefleri.** b0.0.5'te `.btn--quiet` gibi ikincil hedefler `::after` ile 44px'e çıkarıldı; `.channels__item` gibi bazı satırlar hâlâ ölçüm bekliyor.
11. **Uçtan uca test eksik.** Canlı Supabase bağlantısı ve şema doğrulandı; kayıt/onay akışı, DM/arkadaş Realtime'ı, gerçek cihaz (320px), arka plan sekmesi ve Vercel zinciri ölçülmedi. b0.0.6 düzeltmesi Echo'nun arka plan sekmesi senaryosuna girdi; ölçüm hâlâ bekliyor. `auth.users` 0 satır. Faz 6 kapısı.
12. **Test altyapısı yok.** Vitest/RTL kurulmadı; QA manuel senaryolarla yürüyor. Sürüm eşitliği ve `isDemo` temizliği bu maddeden çıktı.
13. **Kategori silme.** `channels.category_id` `on delete set null`; kategori gidince kanallar kategorisiz listeye düşer. Kullanıcıya taşındığına dair geri bildirim yok.
14. **Çeviri kapsamı.** Sözlük kontratı sabit (108 anahtar, iki dil), ama bileşenlerde gömülü metin kaldığı sürece dil değişince o alanlar Türkçe/İngilizce kalır. Yeni UI metni önce `tr.ts`'ye, sonra `en.ts`'ye girer; `any` ile kaçılmaz.
15. **Storage temizliği.** Public URL profil alanından kaldırılsa da eski dosya bucket'ta kalır; kullanıcı kendi klasörünü manuel silebilir ama otomatik yaşam döngüsü yok.

Faz 6 yayın öncesi 1, 2, 8, 9, 11 ve 14 mutlaka kapanır. 3, 12, 13 ve 15 izlenebilir borç; acil değil.

---

## 8. b0.0.6 — Arka plan sekmesi sıçraması (30.11.2026)

**Belirti.** Sekme arka plana alınıp geri dönüldüğünde sayfa yenileniyor ve kullanıcı `/waiting`'e atılıyordu.

**Kök neden (üç katman).**

1. `App.tsx` `useI18n()` çağırıyor ve `useEffect` içinde `data-theme/density/reduceMotion` yazıyordu. `useI18n` modül seviyesinde `useSyncExternalStore` aboneliği kurar; her listener tetiklenmesi App'i yeniden render eder.
2. `visibilitychange` sonrası gelen React/session senkronu bu abonelikleri yeniden tetikledi; `AuthProvider.hydrate()` yeniden çalıştı, `loading` açıldı, `RequireApproval` karar veremeden `/waiting` göründü.
3. `SettingsModal` `profile` değişiminde form state'ini sıfırlıyordu — ayrı dosya, Nova'nın alanı; bu kayıt ona devir notudur.

**Çözüm.**

- `src/lib/preferences.ts` (yeni): `initPreferences()` localStorage'ı bir kez okur, `<html>` dataset ve `lang`'i doğrudan yazar. State yok, abonelik yok, listener yok. `readLanguage()` ve `vyrara.language` anahtarı da burada; `useI18n` ile kopya yok.
- `src/App.tsx`: `useI18n()` çağrısı ve tema effect'i kalktı; `initPreferences()` modül seviyesinde tek kez çağrılır. StrictMode çift render'ı ve `visibilitychange` tekrarları etkisiz.
- `src/hooks/useI18n.ts`: `apply()` aynı değerde listener tetiklemez; `<html lang>` yalnızca burada güncellenir (bootstrap ile aynı değer, çakışma yok); `getSnapshot` referansı sabit.
- `src/context/AuthProvider.tsx`: `lastHydratedIdRef` ile aynı kullanıcı id'sinde `readProfile` yapılmaz; uçuştaki ilk okuma beklenir, sonra yalnızca `setLoading(false)`. `TOKEN_REFRESHED` / `USER_UPDATED` loading'i açmaz (korundu). `visibilitychange` için ek kurulum yok — sorun gereksiz re-render'dı. `refreshProfile` artık kullanıcı id'sine bağlı, token yenilemesinde sabit kalır.
- `src/components/settings/SettingsModal.tsx` form-state sıfırlaması Nova'da; Kai dokunmadı.

**Sahiplik.** Kai: preferences bootstrap, `App.tsx`, `useI18n`, `AuthProvider`, bu iki doc. Nova: SettingsModal form state. Echo: arka plan sekmesi senaryosunu TR/EN ve dark/light için ölçer. Rex ve Pulse: dokunmadı.

**Doğrulama.** `npx.cmd tsc --noEmit` — hata yok. Görsel/oturum doğrulaması Echo'da.

---

## 9. Paylaşımlı katman ve teknik borç notları (b0.0.6 DM cilası)

Bu bölüm Faz 5 cila paketinin sözleşme kaydıdır. Sürüm b0.0.6 / 30.11.2026; kaynak `src/version.ts` (Pulse), dokunulmadı.

**Gömülü select sözleşmesi (`src/lib/social.ts`).** `createClient<Database>` henüz bağlanmadığı için PostgREST gömülü ilişkiler `any` sınırından çıkıyor. Kai bu sınırı yerel projeksiyonlarla kapattı: `firstOf<T>(value: T | T[] | null | undefined)` nesne/tek elemanlı dizi farkını daraltıyor, `ProfileProjection` alan alan eşleme yapıyor. `loadFriends` artık `profile as FriendView` cast'i yerine `toFriendView()` üretiyor; `loadRequests` gömülü `requester` seçimine `avatar_url` ve `status` ekliyor, üye durumunu `memberStatus` olarak taşıyor. FK adları Rex'in `database.ts`'iyle birebir: `friendships_user_a_fkey`, `friendships_user_b_fkey`, `friend_requests_requester_id_fkey`. `respondFriendRequest` içindeki `ignoreDuplicates` yorumu ve idempotent upsert sırası korundu.

**Üyelik filtresi (`src/lib/workspace.ts`).** Rex'in `messages_select_channel_member` ve `dm_messages` / `is_dm_participant` RLS policy'leriyle aynı kapıyı istemci tarafında da kurduk: `loadWorkspace()` artık `server_members` (current user) satırlarını tek doğruluk kaynağı yapıyor. `servers`, `channels`, `categories` yalnızca üye olunan sunuculardan geliyor; `handle_new_server()` owner'ı zaten üye ekliyor, tetikleyici kaçarsa `owner_id === userId` eşleşmesi de kabul ediliyor. `members`, aynı sunuculardaki üyelik eşlemesiyle sınırlanıyor. Cache TTL (30 sn), `invalidateWorkspace()` ve hata/boş veri davranışı değişmedi. `createServer()` sonrası `loadWorkspace(ownerId, true)` owner üyeliğini görür; DM sayfası da aynı filtreli rayı kullanır.

**i18n kontratı.** `tr.ts` / `en.ts` 124 anahtarda birebir; `TranslationKey = keyof typeof tr`, `en.ts` `satisfies Record<keyof typeof tr, string>` korundu. Yeni `dm.*` ve `status.group*` anahtarları sözlüğe girmeden arayüze metin girmez; `any` yok.

**Teknik borçlar (sıralı).**

1. **Gerçek tip bağlantısı hâlâ yok.** `supabase.ts` `createClient<Database>` generic'ini kullanmıyor; gömülü select sonuçları yerel projeksiyonlarla daraltılıyor. Kalıcı çözüm paylaşımlı istemci katmanında generic client ile bağlanmak; Kai + Rex ortak kararı, Faz 5 borcu.
2. **Eski durum noktaları.** Avatar bileşeni rozeti tek kaynak yaptı; eski `::after` / `member-row__dot` / `user-panel__status` noktaları CSS'te duruyor. Nova bunları kaldırana kadar çift nokta riski var (`docs/DESIGN-SYSTEM.md` §12 devir notu).
3. **Üye listesi kapsamı.** `profiles` sorgusu hâlâ 60 satır limitli; üyelik filtresi sonrası büyük topluluklarda üyeler listeden düşebilir. Pagination Faz 5/6 işi.
4. **Sunucu üyeliği okuması.** `server_members_select_all` authenticated için tüm satırları okuyor; üyelik filtresi istemci UX'dir, güvenlik Rex'in RLS policy'lerindedir. Echo zinciri iki dilde/iki temada ölçer.

**Sahiplik.** Kai: `social.ts`, `workspace.ts`, i18n, DM/modül bileşenleri, üç doc. Nova: `.avatar*`, `.dm-mobile-rail`, `.server-rail__dm-label`, `.dm-list__count` stilleri ve eski noktaların kaldırılması. Rex: `database.ts` FK adları doğrulandı, RLS tarafı onda. Pulse: sürüm dosyaları dokunulmadı.
