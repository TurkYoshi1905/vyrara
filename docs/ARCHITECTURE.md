# Vyrara Mimari Notu

> Kai — Baş Mimari. Önce temel, sonra hız.
> Durum: Faz 0–4 teslim. Beta b0.0.4 (29.11.2026). Vyrara Labs. Slogan: _Where the energy gathers._
> `b0.1.0` diye bir sürüm yok. Kaynak `src/version.ts`, değişiklik kaydı `src/updates.ts`, duyuru `README.md`.
> Sürüm tek kaynak: `src/version.ts` → `src/updates.ts` → `README.md` → `package.json` / `package-lock.json`, hepsi b0.0.4 (npm meta `0.0.4-beta`).

Bu dosya kararları ve sınırları kaydeder. Kütüphane tanıtımı değil; neden böyle olduğunu ve nerede kırılacağını yazar.

---

## 1. Yığın

| Katman    | Seçim                                          | Not                                                                                                                                                                                                                     |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI        | React 19.3 + TypeScript 5.9                    | `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` açık. `any` yok, kaçış yok.                                                                                                              |
| Build     | Vite 8 + `@vitejs/plugin-react` 6              | `@` alias'ı `src`'e bakar (hem `tsconfig.paths` hem `vite.resolve`).                                                                                                                                                    |
| Router    | react-router-dom 7                             | `BrowserRouter`, layout route + `<Outlet />` deseni.                                                                                                                                                                    |
| Backend   | `@supabase/supabase-js` 2.119                  | Auth + Postgres + Realtime (`postgres_changes`, `messages` publication açık).                                                                                                                                           |
| Stil      | Düz CSS + CSS custom properties                | `tokens.css` tek doğruluk kaynağı; `workspace.css` ve `overlay.css` alan stilleri. Font Awesome CDN.                                                                                                                    |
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
    ├── main.tsx · App.tsx · vite-env.d.ts
    ├── version.ts             # APP_VERSION = b0.0.4, PHASE, RELEASE_DATE = 2026-11-29
    ├── updates.ts             # b0.0.4 kaydı üstte, ardından b0.0.3 / b0.0.2 / b0.0.1
    ├── types/                 # profile.ts · database.ts · workspace.ts · message.ts · server-settings.ts (paylaşımlı)
    ├── context/               # auth-context.ts · AuthProvider.tsx (hydrate)
    ├── lib/                   # supabase.ts · error-message.ts · workspace.ts · messages.ts · status.ts · social.ts · server-settings.ts (paylaşımlı)
    ├── routes/guards.tsx      # LoadingGate, RequireSession, RequireApproval, GuestOnly
    ├── components/
    │   ├── BrandMark.tsx
    │   ├── app/               # ServerRail · ChannelSidebar · ChatPanel · EmojiPicker · MemberList · MobileNav · CreateServerModal · CreateChannelModal · DeleteServerModal · ServerSettingsModal · ProfileModal · FriendsModal · DmModal
    │   ├── settings/          # SettingsModal.tsx
    │   └── ui/                # Overlay.tsx (portal, blur, focus trap)
    ├── pages/                 # LoginPage · RegisterPage · WaitingPage · AppShell · InvitePage · NotFoundPage · DevPreviewPage
    └── styles/                # tokens · global · auth · waiting · shell · workspace · overlay
```

`supabase/seed.sql` kaldırıldı. `loadWorkspace()` yalnızca Supabase'den okur; veri yoksa boş ekran ve açıklayıcı metin gelir, "ÖRNEK VERİ" rozeti yok. `Workspace.isDemo` alanı tipten ve üretim kodundan tamamen kaldırıldı. `package.json` ve `package-lock.json` artık `0.0.4-beta`; `src/version.ts` ile eşit.

### Supabase MCP kurulumu

Supabase MCP OAuth ile bağlandı. `supabase/schema.sql` içeriği `apply_migration` aracıyla uygulandı, yanıt `{"success":true}`. İlk `list_tables` doğrulaması: `public.profiles`, `servers`, `server_members`, `channels`, `messages`, `reactions` — altısı da `rls_enabled: true`, 0 satır. Proje URL'i ve anon anahtarı `get_project_url` / `get_publishable_keys` ile alınıp `.env.local` dosyasına yazıldı; dosya git tarafından yok sayılıyor, depoya girmez.

b0.0.3 şeması `server_invites`, `friend_requests`, `friendships`, `dm_channels`, `dm_messages` tablolarını ve sunucu/kanal/üyeliğe yeni RLS policy'lerini ekledi; `profiles` artık `bio` ve `banner_url` kolonlarını taşıyor. b0.0.4'te `channel_categories` tablosu ve `channels.category_id` kolonu yine MCP `apply_migration` ile eklendi; RLS okumayı `authenticated`'a açıyor, yazmayı owner/admin ile sınırlıyor.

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
       -> hydrationRef ile yarış kontrolü; eski çözüm yeni state'i bastırmaz
       -> TOKEN_REFRESHED / USER_UPDATED loading'i açmaz, profili sessizce yeniler
       -> fallback: env eksikse loading=false, uyarı bandı, formlar devre dışı
       -> loading=false -> guard'lar karar verir; F5'te /waiting sıçraması yok

ONAY GEÇİŞİ  /waiting
  8 sn'de bir refreshProfile() -> tester_approved true ise /app (replace)
  RequireApproval: onaylı oturumda 15 sn'de bir geçerlilik kontrolü
  -> bayrak false olursa /waiting; oturum açık kalır, kapı kapanır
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

**Mesajlar.** `loadMessages(channelId)` son 200 satırı okur. `sendMessage()` boşluğu temizler, 4000 karakter sınırını korur, `messages` tablosuna yazar. `subscribeToMessages()` `postgres_changes` INSERT olayını `channel_id` filtresiyle dinler; `ChatPanel` gelen mesajı `id` ile dedupe eder, Enter ile gönderir, yeni mesajda alta kaydırır, hata bandında `errorMessage()` çıktısını gösterir. Ses kanalında composer kapalıdır. `CANLI` rozeti yalnızca yapılandırılmış bağlantı ve aktif abonelikte görünür.

**Ayarlar.** `SettingsModal` tam ekran değil; `Overlay` arka planı blur'lar, portal + `role="dialog"` + `aria-modal` + focus trap + Escape + scroll lock. Beş sekme: Hesap, Profil, Görünüm, Güvenlik, Hakkında. Hakkında'da GitHub bağlantısı yok; sürüm bilgisi `VERSION_LABEL`'den gelir. Görünen ad/durum Supabase'e, yoğunluk/hareket tercihi `localStorage`'a yazılır.

**Sunucu yönetimi ve davet.** Sunucu adı dropdown'u "Üye Davet Et" ve "Sunucu Ayarları" seçeneklerini açar; ikincisi yalnızca `owner` / `admin` içindir. `ServerSettingsModal` dört sekme çalıştırır: Genel, Kanallar, Üyeler, Roller. Yazma işleri `src/lib/server-settings.ts` üzerinden Supabase'e gider. Davet kodu 10 haneli alnum (`createInvite()`), link `https://vyrara.vercel.app/invite/<code>` biçiminde panoya kopyalanır. `/invite/:code` kodu doğrular; oturum yoksa `?next=` ile girişe yollar, giriş sonrası davete döner ve `server_members` insert ile katılım tamamlanır. Sunucu ikonları yuvarlak; kalan kutular keskin.

**Arkadaşlar ve DM.** `src/lib/social.ts` kullanıcı adıyla istek gönderme, kabul/red, `friendships` / `dm_channels` upsert, DM okuma-yazma ve `dm_messages` INSERT aboneliğini yönetir. `FriendsModal` ve `DmModal` arayüzü kanal mesajlarıyla aynı 4000 karakter sınırını ve 200 satır okuma limitini kullanır.

**Profil.** `ProfileModal` bio (160 karakter), `banner_url`, `avatar_url` ve durum alanlarını yazar, solda canlı önizleme gösterir. `username` salt-okunur; değişikliği kayıt akışı belirler.

**RLS.** `schema.sql`: mesajlar select `authenticated`, insert/update/delete yalnızca `author_id = auth.uid()`. b0.0.3 ile `servers` update/delete, `server_members` update, `channels` write, arkadaş/DM ve davet policy'leri eklendi; davet select anon'a açık. b0.0.4'te `channel_categories_select_all` okumayı authenticated'a açıyor; insert/update/delete yalnızca ilgili sunucunun owner/admin üyeliğiyle geçiyor. Tepki policy'leri hazır ama UI yok. Anon key sır değildir; kapıyı RLS kapatır. `messages` ve `dm_messages` realtime publication'da.

---

## 6. Faz durumu ve sonraki adımlar

| Faz | Durum | Odak                                                        |
| --- | ----- | ----------------------------------------------------------- |
| 0   | Tamam | İskelet, marka, tasarım token'ları                          |
| 1   | Tamam | Auth, tester kapısı, SPA yönlendirmesi                      |
| 2   | Tamam | App Shell, kanal navigasyonu, mobil gezinme, SettingsModal  |
| 3   | Tamam | Canlı sohbet, mesaj gönderme, emoji, Realtime               |
| 4   | Tamam | Arkadaşlar/DM, davet, sunucu ayarları, kategori sistemi     |
| 5   | Açık  | Performans: 500 kB chunk uyarısı, ikincil dokunma hedefleri |
| 6   | Açık  | Gerçek cihaz + DM/Realtime ölçümü, Vercel yayını            |

**Faz 3 ne teslim etti.** `messages` tablosuna gerçek okuma/yazma, `postgres_changes` aboneliği, 4000 karakter sınırı, Enter ile gönderim, emoji seçici, `CANLI` göstergesi, otomatik scroll ve kullanıcıya dönük hata mesajları. Örnek veri ve `seed.sql` gitti; boşluk artık dürüstçe boş görünüyor.

**Faz 4 ne teslim etti.** Arkadaş isteği/kabul, DM modalı ve Realtime aboneliği, davet kodu ve `/invite/:code` sayfası, sunucu ayarları, gelişmiş profil ve kalıcı sunucu/kanal seçimi. b0.0.4 ile kategori sistemi, `CreateChannelModal` ve adı yazarak onaylanan sunucu silme eklendi. `/app/*` nested route'u hâlâ açık; presence ve tepki arayüzü bu turda gelmedi.

**Faz 5 — Performans ve cila.** Build 500 kB chunk uyarısı bölünmeli; `.channels__item` 36px, `.chat__attach/.chat__send` 4px, `.field__toggle` 6px gibi ikincil hedefler 44px'e çıkmalı. Yönlendirme zinciri tek karar noktasına indirgenir, RLS policy'leri gözden geçirilir.

**Faz 6 — Ölçüm ve yayın.** MCP ile gerçek Supabase şeması uygulandı, URL ve anon key `.env.local`'de; şimdi sıra kullanıcı hesabında. Gerçek tester kaydı/onayı, kanal ve DM mesaj gönderimi son kullanıcı kendi hesabıyla ölçülecek. Gerçek cihaz testi, arka plan sekmesinde DM/arkadaş Realtime'ı, 8/15 sn polling gecikmesi ve Vercel zinciri bu fazda. Build metadata ve sürüm bildirimi aynı fazda. Pulse yönetir.

---

## 7. Riskler ve teknik borçlar

1. **`.env.local` dolu, ama kırılgan.** URL ve anon key MCP ile alınıp yerel dosyaya yazıldı; git dosyayı yok sayıyor, depoya girmez. `/login` uyarı bandı göstermiyor, submit aktif; yanlış kimlikte gerçek 400 yanıtı "E-posta veya şifre yanlış." olarak görünüyor. Dosya silinirse eski fallback devrede: boş ekran + devre dışı form. Demo veri geri gelmeyecek — bu ürün kararı.
2. **RLS olmadan veri açık.** Anon key herkese açık. `messages_select_all` authenticated için tüm mesajları okuyor; kanal üyeliği policy'de yok. Yazma `author_id = auth.uid()` ile sınırlı. Faz 5'te sertleştirme.
3. **Tip cast'leri.** `Profile`, `ChatMessage`, `Server`, `Channel` dönüşleri elle cast ediliyor; `createClient<Database>` henüz bağlanmadı. Şema kayarsa sessizce yanlış tip görürüz.
4. **Kullanıcı adı yarışı.** İstemci ön kontrolü TOCTOU'ya açık; `handle_new_user()` çakışmada sekiz haneli sonek ekliyor, kullanıcı hata almadan `@ali_48291035` görüyor.
5. **Geçerlilik gecikmesi.** `/waiting` 8 sn, `RequireApproval` 15 sn polling; arka plan sekmesinde tarayıcı interval'i yavaşlatır.
6. **Tepki arayüzü yok.** `reactions` şemada ve policy'lerde var, UI yok. DM/arkadaş katmanı geldi; Realtime davranışı son kullanıcıyla ölçülmedi, presence de bekliyor.
7. **Mesaj geçmişi sınırlı.** `loadMessages` 200 satır, pagination yok; 201. mesaj ilk açılışta görünmez.
8. **Realtime dayanıklılığı.** Sadece INSERT dinleniyor; `edited_at` güncellemeleri canlı yansımaz. Kopma sonrası yeniden abonelik/üstel geri çekilme yok.
9. **Paket boyutu.** Vite 500 kB chunk uyarısı duruyor; Faz 5'te bölme gerekli.
10. **İkincil dokunma hedefleri.** Kanal satırı ve ikon butonları 44px altında; Faz 5 cila paketinde.
11. **Uçtan uca test eksik.** Canlı Supabase bağlantısı ve şema doğrulandı; kayıt/onay akışı, DM/arkadaş Realtime'ı, gerçek cihaz (320px), arka plan sekmesi ve Vercel zinciri ölçülmedi. `auth.users` 0 satır. Faz 6 kapısı.
12. **Test altyapısı yok.** Vitest/RTL kurulmadı; QA manuel senaryolarla yürüyor. Sürüm eşitliği ve `isDemo` temizliği bu maddeden çıktı.
13. **Kategori silme.** `channels.category_id` `on delete set null`; kategori gidince kanallar kategorisiz listeye düşer. Kullanıcıya taşındığına dair geri bildirim yok.

Faz 6 yayın öncesi 1, 2, 9 ve 11 mutlaka kapanır. 3 ve 12 izlenebilir borç; acil değil.
