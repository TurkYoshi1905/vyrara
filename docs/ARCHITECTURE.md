# Vyrara Mimari Notu

> Kai — Baş Mimari. Önce temel, sonra hız.
> Durum: Faz 0 (temel) + Faz 1 (auth + tester kapısı) tamam. Beta b0.0.1. Marka: Vyrara Labs. Slogan: _Where the energy gathers._

Bu dosya kararları ve sınırları kaydeder. Kütüphane tanıtımı değil; neden böyle olduğunu ve nerede kırılacağını yazar.

---

## 1. Yığın

| Katman    | Seçim                                          | Not                                                                                                                       |
| --------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| UI        | React 19.3 + TypeScript 5.9                    | `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` açık. `any` yok, kaçış yok.                |
| Build     | Vite 8 + `@vitejs/plugin-react` 6              | `@` alias'ı `src`'e bakar (hem `tsconfig.paths` hem `vite.resolve`).                                                      |
| Router    | react-router-dom 7                             | `BrowserRouter`, layout route + `<Outlet />` deseni.                                                                      |
| Backend   | `@supabase/supabase-js` 2.119                  | Auth + Postgres. Realtime henüz bağlı değil.                                                                              |
| Stil      | Düz CSS + CSS custom properties                | Kütüphane yok. `tokens.css` tek doğruluk kaynağı. Inter + Space Grotesk, ikonlar Font Awesome CDN.                        |
| Dağıtım   | Vercel                                         | `vercel.json` mevcut: `framework: vite`, `cleanUrls: true`, `/(.*)` → `/index.html`. Doğrudan rota açılışlarında 404 yok. |
| Doğrulama | `npm run build` = `tsc --noEmit && vite build` | Tip hatası build'i düşürür. Bu kasıtlı.                                                                                   |

Renkler: koyu zemin (`#0B0E12`), elektrik mavisi `#3B82F6`, asit yeşili `#B6FF3D`. Mor yok, gradient-marketing yok. İnsan yazdığı gibi yazıyoruz: kısa, iddialı, net.

---

## 2. Klasör yapısı (gerçek dosyalar)

```
Vyrara Sohbet Topluluk Web Uygulaması/
├── index.html                 # lang="tr", theme-color #0B0E12, font/icon CDN
├── package.json               # v0.0.1-beta, script'ler
├── tsconfig.json              # strict, @/* -> src/*
├── vite.config.ts             # react plugin, @ alias, port 5173, host: true
├── eslint.config.js           # ESLint 9 flat config
├── vercel.json                # vite + cleanUrls, /(.*) -> /index.html (SPA fallback)
├── .env.example               # VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY şablonu
├── README.md                  # kurulum, rotalar, yol haritası, ekip
├── public/
│   └── favicon.svg            # sekme ikonu, index.html'de bağlı
├── supabase/
│   ├── schema.sql             # tablolar, trigger'lar, RLS policy'leri
│   └── README.md              # şema ve RLS çalışma notları
└── src/
    ├── main.tsx               # createRoot -> StrictMode -> BrowserRouter -> AuthProvider -> App
    ├── App.tsx                # route tablosu (tek yönlendirme merkezi)
    ├── vite-env.d.ts          # VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY tipleri
    ├── version.ts             # APP_VERSION, PHASE, RELEASE_DATE, VERSION_LABEL
    ├── updates.ts             # UpdateNote[], UPDATE_NOTES (en yeni kayıt üstte)
    ├── types/
    │   ├── profile.ts         # Profile + UserStatus ('online'|'idle'|'dnd'|'invisible')
    │   └── database.ts        # Database: profiles, servers, server_members, channels, messages, reactions
    ├── context/
    │   ├── auth-context.ts    # AuthContext, useAuth(), SignUpInput, AuthContextValue
    │   └── AuthProvider.tsx   # session/profile/loading state, auth dinleyicisi, CRUD çağrıları
    ├── lib/
    │   ├── supabase.ts        # createClient + isSupabaseConfigured
    │   └── error-message.ts   # Supabase hata mesajlarını Türkçeye çevirir
    ├── routes/
    │   └── guards.tsx         # LoadingGate, RequireSession, RequireApproval, GuestOnly
    ├── components/
    │   └── BrandMark.tsx      # keskin V + asit yeşili nabız çizgisi (tek marka işareti)
    ├── pages/
    │   ├── LoginPage.tsx      # e-posta + şifre, görünürlük toggle, hata bandı
    │   ├── RegisterPage.tsx   # görünen ad / kullanıcı adı / e-posta / şifre
    │   ├── WaitingPage.tsx    # tester onayı bekleme, 8 sn polling, manuel yenile
    │   ├── AppShell.tsx       # sunucu rayı + kanallar + sohbet iskeleti (statik veri)
    │   └── NotFoundPage.tsx   # 404 · SİNYAL YOK
    └── styles/
        ├── tokens.css         # renk/ölçü/tipografi/hareket token'ları
        ├── global.css         # reset, btn, boot-screen, pulse-line, reduced-motion
        ├── auth.css           # iki panelli auth düzeni, 900px kırılma
        ├── waiting.css        # bekleme kartı, status ping, sweep animasyonu
        └── shell.css          # 3 kolonlu shell, 760px kırılma (kanallar gizlenir)
```

Şema, tipler, sürüm dosyaları, env şablonu, README ve SPA yönlendirmesi mevcut. Dosyada henüz olmayanlar: `SettingsModal`, mesaj/reaksiyon bileşenleri ve test dosyaları.

---

## 3. Auth akışı (metin diyagramı)

```
KAYIT  /register
  form -> signUp({displayName, username, email, password})
       -> doğrula: görünen ad 2-40 karakter (Unicode)
                   kullanıcı adı /^[a-z0-9_]{3,20}$/
                   şifre >= 8 karakter
       -> profiles SELECT id WHERE username = handle (maybeSingle)
          └─ kayıt varsa -> "Bu kullanıcı adı alınmış."
       -> auth.signUp({email, password, options.data:{display_name, username}})
       -> DB trigger: auth.users -> profiles satırı (tester_approved = false)
       -> dönüş: { emailConfirmationRequired: !data.session }
          ├─ e-posta onayı AÇIK: oturum yok -> RegisterPage "E-postanı doğrula." ekranı
          │    link tıklanınca oturum gelir, guard zinciri /waiting'e bırakır
          └─ e-posta onayı KAPALI: oturum var -> readProfile -> /waiting

GİRİŞ  /login
  form -> signIn(email, password) -> auth.signInWithPassword
       -> onAuthStateChange -> session set -> readProfile
       -> navigate('/app', {replace:true})
       -> RequireApproval karar verir: onaylı -> /app, değil -> /waiting

BAŞLANGIÇ  main.tsx
  AuthProvider mount
       -> env eksikse: loading=false, uyarı bandı, formlar devre dışı
       -> env varsa: getSession() -> session + readProfile
       -> onAuthStateChange aboneliği (tek gerçeklik kaynağı)
       -> loading=false -> guard'lar karar verir

ONAY GEÇİŞİ  /waiting
  8 sn'de bir refreshProfile() -> profiles WHERE id = user.id
       -> tester_approved === true ise isApproved=true -> navigate('/app', replace)
       -> kullanıcı "Durum yenile" ile aynı yolu tetikleyebilir
       -> çıkış: auth.signOut() + profile=null
```

Kritik nokta: oturum varlığı ile onay ayrı şeyler. `session` kapıyı açar, `tester_approved` içeri girmeyi belirler. İkisini birbirine karıştırmayacağız.

---

## 4. Route koruma mantığı

`src/App.tsx` tek yönlendirme tablosu. `/` doğrudan `/app`'e gider; son kararı guard verir.

| Guard             | `loading === true` | Reddetme koşulu                               | Korunan yollar        |
| ----------------- | ------------------ | --------------------------------------------- | --------------------- |
| `GuestOnly`       | `LoadingGate`      | `session` varsa → `/app`                      | `/login`, `/register` |
| `RequireSession`  | `LoadingGate`      | `session` yoksa → `/login`                    | `/waiting`            |
| `RequireApproval` | `LoadingGate`      | yoksa → `/login`, onaylı değilse → `/waiting` | `/app`, `/app/*`      |

Üç guard da aynı `LoadingGate`'i gösterir: marka + "Vyrara bağlanıyor..." Kullanıcı birden fazla farklı yükleniyor ekranı görmez. Karar hep `loading` bittikten sonra verilir; aksi halde ilk render'da oturum `null` görünüp gereksiz `/login` sıçraması olur.

`RequireApproval` onaylı oturumlarda 15 saniyede bir `refreshProfile()` çalıştırır (`guards.tsx:31-38`). Yönetici `tester_approved` bayrağını `false` çekerse `isApproved` düşer, guard `/waiting`'e atar: oturum açık kalır, kapı kapanır. `/waiting` tarafındaki 8 sn polling ile karıştırma — biri onay bekleme, diğeri onay geçerliliği. Arka plan sekmesinde interval yavaşlar; gerçek gecikme Faz 6'da ölçülecek.

Bilinçli bir yan etki: onay bekleyen kullanıcı `/login`'e giderse `GuestOnly` onu `/app`'e, `RequireApproval` tekrar `/waiting`'e atar. İki sıçrama var ama sonuç stabil. Faz 2'de tek karar verify edilecek.

`/app/*` tanımlı ama alt route yok: `/app/kanal/genel` kabuğu açar, içi boş kalır. Faz 2'de nested `<Outlet />` eklenecek.

---

## 5. Supabase profil okuma ve veri akışı

`PROFILE_COLUMNS = 'id, username, display_name, avatar_url, status, tester_approved, created_at'`. Sorgu her zaman `.eq('id', userId).maybeSingle()` — profil yoksa hata değil `null` döner, bu da "bekliyor" durumunu temiz karşılar. Hata gelirse `console.error` + `profile=null`; sessizce eski profili tutmayız.

```
signIn / signUp / onAuthStateChange
        │
        ▼
   session state ──────► refreshProfile() ──► profiles SELECT ──► profile state
        │                                                            │
        └──────────────► useMemo(AuthContextValue) ◄──────────────────┘
                                  │
                                  ▼
                          useAuth() tüketicileri
                    guards · WaitingPage · AppShell
```

`AuthContextValue` değişmez bir kontrat: `session`, `user`, `profile`, `loading`, `isApproved`, `configured`, `signIn`, `signUp`, `signOut`, `refreshProfile`. `signUp` artık `{ emailConfirmationRequired: boolean }` döndürür; `RegisterPage` doğrulama ekranına bu bayrakla karar verir. `useAuth()` context yoksa hata fırlatır — sessiz `undefined` dönüşü yok. `isApproved` doğrudan `profile?.tester_approved === true`; başka bir türevi yok.

Şu an tek yazma yolu auth. `AppShell` sadece okur: `SERVERS` ve `CHANNELS` statik diziler, mesaj input'u `disabled`. Faz 3'te composer açılana kadar böyle kalacak.

---

## 6. Faz 2–6 genişletme noktaları

Faz haritası README ile aynı: **0** temel · **1** auth + tester kapısı (bu sürüm) · **2** App Shell + kanal navigasyonu + SettingsModal · **3** gerçek zamanlı sohbet · **4** sosyal katman · **5** cila · **6** yayın.

**Faz 2 — App Shell, kanal navigasyonu ve SettingsModal.** `AppShell` statik `SERVERS`/`CHANNELS` dizilerinden `servers` ve `channels` tablolarına geçer; `/app/:server/:channel` nested route ve 760px altında kanal drawer'ı gelir. `src/types/database.ts` hazır, veri katmanı beklemiyor. `SettingsModal` tam ekran OLMAYACAK: shell arka planda görünür kalır, üstüne yarı saydam katman + `backdrop-filter: blur(...)` uygulanır; kart merkezde, genişliği sınırlı, köşeleri `tokens.css`'ten gelir. `document.body`'ye portal, `role="dialog"`, `aria-modal`, Escape ile kapanma, focus trap, `onClose: () => void` — hepsi zorunlu. Blur opaklığın yerine geçmez; arka plan okunabilir ama dokunulamaz olur. Nova blur token'ını ve mikro geçişi yazar, Echo gerçekten blur olduğunu ve 360px'de taşmadığını test eder, Kai prop tiplerini cilalar.

**Faz 3 — Gerçek zamanlı sohbet.** `messages` tablosuna yazma, Supabase Realtime `postgres_changes` aboneliği ve optimistic gönderim. Mevcut `chat__*` sınıfları hazır; composer'ı etkinleştirmek yeterli. Bağlantı koparsa yeniden abone olma ve üstel geri çekilme. `/waiting` polling'ini Realtime'a çevirmek ilk aday — 8 sn gecikme kabul edilebilir ama gereksiz.

**Faz 4 — Sosyal katman.** `presence` ile status yayınlama (online/idle/dnd/invisible), yazıyor göstergesi, `reactions` tablosuna tepkiler; ses/video ve medya paylaşımının temeli. Tip karşılıkları `database.ts` içinde tanımlı, şema `schema.sql` ile senkron.

**Faz 5 — Cila.** Roller ve moderasyon, küçük dokunma hedefleri, 320px kırılma ve performans temizliği. RLS zaten `supabase/schema.sql` içinde: `profiles_select_public`, `profiles_update_own`, `guard_profile_self_update`. Yeni tabloların policy'leri veriyle birlikte yazılır, Faz 5'te sertleştirilir — güvenlik sonraya bırakılmaz. Anon key sır değildir; kapıyı RLS kapatır. İstemci kontrolleri yalnızca UX'tir.

**Faz 6 — Yayın.** Genel yayın, gözlemlenebilirlik ve Vercel preview pipeline. Sürüm tek kaynakta: `src/version.ts` üretir, `LoginPage`, `RegisterPage`, `WaitingPage` ve `AppShell` `VERSION_LABEL`'i import eder; elle yazılan etiket kalmadı. `src/updates.ts` geçmiş kayıtları tutar, o dizgi değişmez. Build metadata, kullanıcıya sürüm bildirimi ve gerçek Supabase/Vercel ölçümü bu fazda.

---

## 7. Riskler ve teknik borçlar

1. **Placeholder client.** `supabase` env olmasa da oluşturulur (`placeholder.supabase.co`). Formlar devre dışı olduğu için bugün patlamaz ama `AuthProvider` dışından yapılacak bir çağrı ağ hatası üretir. İdeal: client'ı `configured` durumuna göre kurmak.
2. **Schema cast'i.** `data as Profile | null` tip kaymasını gizler. `src/types/database.ts` hazır ama `AuthProvider` hâlâ `Profile` cast'i kullanıyor; `createClient<Database>` bağlanınca kalkacak.
3. **Kolon listesi elle.** `PROFILE_COLUMNS` ile `Profile` arayüzü ayrı tutuluyor; biri değişip diğeri kalabilir.
4. **Kullanıcı adı yarışı.** İstemci ön kontrolü TOCTOU'ya açık; `AuthProvider.tsx:99` yorumu artık doğru (profiller herkese açık okunur, güvence DB'de). Gerçek garanti: `handle_new_user()` trigger'ı + unique constraint. Çakışmada kullanıcı sessizce sonek alıyor; UX Faz 2'de düzeltilecek.
5. **Onay gecikmesi.** İki ayrı polling var: `/waiting` 8 sn, `RequireApproval` 15 sn (geri çekilen onay için). Realtime Faz 3'te; arka plan sekmesinde tarayıcı interval'i yavaşlatır, üretim ölçümü Faz 6'da.
6. **SPA fallback — kapandı.** `vercel.json`: `framework: vite`, `cleanUrls: true`, `/(.*)` → `/index.html`; Vercel önce gerçek dosyaları sunduğu için `/assets/*` bozulmaz. `/app`, `/login`, `/waiting` doğrudan açılışta 404 dönmüyor (Echo doğruladı: `QA-REPORT.md:16`). Kayıt olarak duruyor, artık borç değil.
7. **Boş alt route.** `/app/*` kabuğu açıyor, içerik yok. Faz 2'de kapanacak.
8. **Yutulan hatalar.** `WaitingPage` ve `AppShell` içinde `void signOut()`; hata kullanıcıya gösterilmiyor.
9. **Mobil kanal erişimi.** 760px altında `.shell__channels { display:none }`; kanal değiştirme imkânı yok. Drawer gerekli.
10. **Dış CDN bağımlılığı.** Fontlar ve Font Awesome ağa bağlı; offline/CSP altında ikonlar düşer.
11. **Hata mesajı tablosu.** `error-message.ts` sabit anahtarlar; bilinmeyen Supabase mesajı İngilizce görünür.
12. **Test altyapısı yok.** Vitest/RTL kurulmadı; QA şimdilik manuel senaryolarla yürüyor (Echo).

Borç listesi kapanmadan Faz 2'ye geçmek caizdir; ama 1 ve 11 maddeler Faz 6 yayın öncesi mutlaka kapanır. 6 kapandı, yalnızca iz için listede.
