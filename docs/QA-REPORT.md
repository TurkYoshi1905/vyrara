# Vyrara QA Raporu — Echo

Tarih: 2026-11-28 · Sürüm: b0.0.1 · Beta · Vyrara Labs · Güncelleme: ana oturumun düzeltmeleri sonrası

## Özet

**11 temel kontrol geçti / 11 düzeltme doğrulandı / 3 açık / 0 kritik.**

Bu turda kaynak ve dokümanları yeniden okudum; build/lint sonuçları ana oturumdan geldi (`82 modül`, hata yok). `dist/`'e yazmamak için build'i tekrar çalıştırmadım. Canlı tarayıcı kontrolü de ana oturum yapıldı: `/register` masaüstü + 375px mobil, yatay taşma yok (`scrollWidth 375 = innerWidth 375`), konsol hatası yok, 404 yok. Favicon `public/favicon.svg` olarak mevcut ve `index.html:12`'de bağlı.

Kalan üç madde Faz 2–6'ya devredildi. Kritik bulunmuyor.

## Temel kontroller (geçen)

1. **Rota tablosu tam.** `/login`, `/register`, `/waiting`, `/app` tanımlı; `/` → `/app`, bilinmeyen yol → `NotFoundPage` (`App.tsx:12-28`).
2. **SPA rewrite doğru.** `vercel.json` `framework: vite`, `cleanUrls: true`, `/(.*)` → `/index.html`. `/assets/*` bozulmaz; dört rota doğrudan açıldığında 404 dönmez.
3. **Kayıt formunda dört alan var:** görünen ad, kullanıcı adı, e-posta, şifre (`RegisterPage.tsx`). Şifre toggle'ı `aria-label` taşıyor.
4. **Onay kapısı çalışıyor.** `RequireSession` oturumsuzu `/login`'e, `RequireApproval` onaysızı `/waiting`'e atıyor; `isApproved` → `profile?.tester_approved === true` (`guards.tsx:20-44`, `AuthProvider.tsx:140`).
5. **Bekleme sayfasında polling var.** 8 saniyede bir `refreshProfile()`, "Durumu yenile" ile manuel tetikleme, onay gelince `/app`'e `replace` navigasyon (`WaitingPage.tsx`).
6. **Sürüm dosyaları yerinde.** `APP_VERSION = 'b0.0.1'`, `RELEASE_DATE = '2026-11-28'`, `UPDATE_NOTES` içinde b0.0.1 kaydı sekiz maddeyle duruyor.
7. **Ayarlar modalı dokümanda doğru tanımlı.** Tam ekran değil, arka plan blur'lu, portal + `role="dialog"` + `aria-modal` + focus trap + Escape + scroll lock (`DESIGN-SYSTEM.md:187-217`, `ARCHITECTURE.md:162`). Kodda yok — Faz 2 işi, beklenen.
8. **Responsive kırılmalar var.** Auth 900px, marka 380px, shell 760px, `dvh`, `prefers-reduced-motion` bloğu.
9. **Ana dokunma hedefleri 44px+.** `.btn` 44px, `.field__control` 46px, PC ray kutuları 44px.
10. **Font Awesome 7.3.1 bağlı; mor sızmadı.** CDN link'i `index.html`'de tam sürümle geliyor. Gradyanlar mavi/asit yeşili/border tonlarında, mor hex yok.
11. **Şema ile okuma uyuşuyor, RLS tutarlı.** `PROFILE_COLUMNS` yedi kolonun tamamı `profiles` içinde (`AuthProvider.tsx:10`, `schema.sql:12-20`). Select anon+authenticated açık, update kendi satırıyla sınırlı, sütun yetkisi üç alan, onay bayrağı trigger ile korunuyor.

## Kapatılanlar

1. **`ARCHITECTURE.md` / `AGENTS.md` güncellendi.** "vercel.json henüz yok", "SPA fallback yok", "bugün yok" listeleri kalktı; mevcut dosyalar doğru gösteriliyor. Faz haritası README ile hizalandı: 2 App Shell + SettingsModal, 3 gerçek zamanlı sohbet, 4 sosyal katman, 5 cila/RLS sertleştirme, 6 yayın.
2. **Modal ölçü cümlesi düzeldi.** `DESIGN-SYSTEM.md:189` artık "genişlik ~%60-65, yükseklik ~%82, toplam alanın yaklaşık yarısı" diyor; `min(860px, 92vw)` / `82dvh` ölçüleriyle uyumlu. "%75" iddiası kalktı.
3. **320px bekleme ekranı düzeldi.** `waiting.css:144` `flex-wrap`, `:151` `min-width: 0`, `:158-162` 380px altında ghost buton tam genişlik. 375px tarayıcı ölçümünde yatay taşma yok.
4. **Kolon adı düzeldi.** `README.md:73` artık `tester_approved` diyor.
5. **Tip ile RLS uyuştu.** `src/types/database.ts:29-35` `Update` tipinden `username` ve `tester_approved` kaldırıldı; sütun yetkisiyle aynı hale geldi.
6. **Yanlış yorum kalktı.** `AuthProvider.tsx:99` artık "Profiller herkese açık okunur; asıl güvence DB'deki unique constraint" diyor.
7. **E-posta onayı akışı düzeldi.** `signUp` `{ emailConfirmationRequired }` döndürüyor (`AuthProvider.tsx:123`), `RegisterPage.tsx:27-32` doğrulama ekranına geçiyor, `:67-72` "E-postanı doğrula." mesajını gösteriyor. Kayıt artık `/waiting`'e sıçramıp `/login`'e düşmüyor.
8. **Onay geri çekme kapanıyor.** `RequireApproval` 15 saniyede bir `refreshProfile()` çalıştırıyor (`guards.tsx:31-38`); bayrak `false` olunca guard `/waiting`'e atıyor. Oturum açık kalıyor, kapı kapanıyor — doğru davranış.
9. **Şifre eşiği mesajı düzeldi.** `error-message.ts:5` artık "Şifre en az 8 karakter olmalı." diyor; istemci doğrulamasıyla aynı.
10. **Sürüm tek kaynağa bağlandı.** `LoginPage`, `RegisterPage`, `WaitingPage`, `AppShell` `@/version` içindeki `VERSION_LABEL`'i import ediyor; elle yazılan `BETA b0.0.1` dizgileri kalktı.
11. **Favicon ve temiz konsol.** `public/favicon.svg` mevcut, `index.html:12`'de bağlı; 404 yok, konsol hatası yok. Build (82 modül) ve lint ana oturumda tekrar geçti.

## Açık / Faz 2–6'ya devredilenler

1. **İkincil dokunma hedefleri 44px altında.** `.channels__item` 36px, `.channels__logout` 7px padding, `.chat__attach/.chat__send` 4px, `.field__toggle` 6px, `.btn--quiet` 40px, mobil ray kutuları 40px. `::after` ile hit alanı büyütme işi Nova'da; Faz 2–5 cila paketinde kapanacak. Ana CTA ve input'lar 44px+, sorun yok.
2. **Mobilde kanal değiştirme yok.** 760px altında `.shell__channels { display: none }`; drawer, `fa-bars` tetikleyici ve `aria-expanded` Faz 2'de gelecek. Şu an alt tab sadece gösterim.
3. **Gerçek Supabase + Vercel testi yapılmadı.** `.env.local` boş, canlı proje ve deploy yok. Tarayıcı kontrolü yalnızca `/register` ekranını kapsıyor; kayıt → onay → `/app` zinciri, 15 sn polling'in arka plan sekmesinde davranışı ve Vercel rewrite'ı üretimde Faz 6 yayın öncesi ölçülmeli.

Not: `ARCHITECTURE.md:170,179` hâlâ eski borç cümlelerini taşıyor (beş yerde elle sürüm yazımı ve `AuthProvider.tsx:96` yorumu). Kod düzeldi, risk satırları güncellenmedi; Faz 6 yayın notuna bağlanabilir.

## Kritik

Yok.

## Kenar durumları

1. **`.env.local` yokken giriş denemesi.** Given: URL ve anon key boş. When: `/login` açılır. Then: uyarı bandı görünür, "İçeri gir" disabled; `/app` doğrudan açılırsa `/login`'e düşer. Placeholder client hâlâ oluşturuluyor; `AuthProvider` dışından çağrı gelirse ağ hatası üretir.
2. **E-posta onayı kapalıyken kayıt.** Given: Confirm email = off. When: form gönderilir. Then: `emailConfirmationRequired = false`, sayfa doğrudan `/waiting`'e gider. `onAuthStateChange` ile form navigasyonu üst üste çalışabildiği için `GuestOnly` → `/app` → `RequireApproval` → `/waiting` zinciri oluşabilir; son ekran doğru, sıçrama kirliliği sürüyor.
3. **E-posta onayı açıkken kayıt.** Given: Confirm email = on. When: form gönderilir, link henüz tıklanmadı. Then: `signUp` oturum döndürmez, `RegisterPage` "E-postanı doğrula." ekranını gösterir; `/login`'e yanlış yönlendirme yok. Link tıklanınca oturum gelir, guard zinciri önce `/app`, sonra onay yoksa `/waiting` bırakır.
4. **Kullanıcı adı çakışması / yarış.** Given: iki kullanıcı aynı anda `ali` handle'ını deniyor. When: istemci ön kontrolü boş geçiyor, ikinci `signUp` tetikleyiciye düşüyor. Then: `handle_new_user()` sekiz haneli sonek ekler; kullanıcı hata almaz, `@ali_48291035` görür. Benzersizlik korunur, UX sessizce değişir.
5. **Onay beklerken sayfa yenileme.** Given: oturum saklı, `tester_approved = false`. When: F5 ya da `/waiting` doğrudan açılır. Then: `getSession()` → `readProfile()` → bekleme ekranı; 8 sn polling yeniden kurulur. Onay gelince geçiş en geç bir tur içinde olur; arka plan sekmesinde tarayıcı interval'i yavaşlatabilir.
6. **Onay bekleyen kullanıcı `/login`'e gidince.** Given: oturum var, onay yok. When: adres çubuğuna `/login` yazılır. Then: `GuestOnly` → `/app`, `RequireApproval` → `/waiting`. İki yönlendirme, sonuç stabil.
7. **Onay `/app` içindeyken geri alınırsa.** Given: kullanıcı kabukta, yönetici SQL ile bayrağı `false` yapar. When: kullanıcı gezinmez. Then: 15 sn'lik geçerlilik polling'i `isApproved`'u `false` yapar, guard `/waiting`'e atar. Oturum açık kalır; mesaj yazma kapalı olduğu için bugün veri sızıntısı yok. Gerçek Supabase üzerinde gecikme ölçülmedi.
8. **320px genişlikte bekleme ekranı.** Given: 320px görünüm, kart 28px iç padding. When: `/waiting` açılır. Then: butonlar `flex-wrap` ile sarılır, 380px altında ghost buton tam genişliğe geçer. 375px tarayıcı ölçümünde `scrollWidth 375 = innerWidth 375`; 320px ölçümü hâlâ yapılmadı.
9. **Doğrudan `/app/kanal/genel` açılışı.** Given: Vercel production URL. When: alt rota adres çubuğundan açılır. Then: rewrite `index.html` döner, `/app/*` ile `AppShell` açılır, 404 yok; içerik boş kalır, nested `<Outlet />` Faz 2'de gelecek.

## Son söz

On bir maddeyi kapattık; 320px taşma yok, e-posta onayı doğru ekrana düşüyor, onay geri alınunca kapı 15 saniye içinde kapanıyor. Ben yine de gerçek Supabase ve Vercel üzerinde onay zincirini görmeden, özellikle arka plan sekmesinde polling gecikmesini ölçmeden dosyayı imzalamıyorum; üç madde Faz 2–6'da bekliyor.

— Echo
