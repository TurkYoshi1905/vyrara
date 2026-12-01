# Vyrara QA Raporu — Echo · b0.0.6

Tarih: 2026-11-30 · Güncel sürüm: b0.0.6 (npm `0.0.6-beta`) · Vyrara Labs · Beta
Önceki kayıtlar: b0.0.5 · b0.0.4 · b0.0.3 · b0.0.2 · b0.0.1 · b0.1.0 (geçmiş Faz 2 kaydı) — hepsi geçmiş, aşağıda korunuyor.

## b0.0.6 · DM üç kolon, sunucu rayı ve profil görünürlüğü — 30.11.2026

Sürüm değişmedi: **b0.0.6**, npm `0.0.6-beta`, `version.ts:2,8` → `APP_VERSION='b0.0.6'` / `RELEASE_DATE='2026-11-30'`. `package.json:4` `0.0.6-beta`; `docs/AGENTS.md:7` de b0.0.6 yazıyor — bu turda **yeni bir sürüm çelişkisi yok**. Bu bölüm raporun en üstüne eklendi; "Discord aşinalığı ve kalıcılık" kaydı aşağıda geçmiş olarak duruyor. Kod Kai (bileşen/i18n/sözleşme), Rex (tip/şema), Nova (CSS) tarafından paralel düzeltiliyor; ben **yalnızca bu dosyaya** yazdım. Satır numaraları bu turun çalışma kopyasına ait; paralel düzeltme sonrası yeniden okunur. Okunan kaynaklar: `pages/DirectMessagesPage.tsx`, `pages/AppShell.tsx`, `components/app/{ServerRail,MemberList,ChatPanel,ChannelSidebar,UserProfileModal,ProfileModal}.tsx`, `components/ui/{AvatarUpload,Overlay}.tsx`, `components/settings/SettingsModal.tsx`, `lib/{social,storage,preferences}.ts`, `hooks/useI18n.ts`, `i18n/{tr,en}.ts`, `styles/{workspace,overlay,tokens}.css`, `version.ts`, `package.json`.

**Özet: 0 / 15 senaryoya "geçti" imzası ATILMADI · 12 kontrol kaynakta doğrulandı · 9 bulgu (3 bloklayıcı: derleme, mobil yerleşim, görsel önizleme) · 6 açık · 0 kritik üretim hatası.** Derleme şu an kırık: `npx.cmd tsc --noEmit` **3 TS hatası** (`social.ts:61,83,84`), `package.json:9` build script'i `tsc --noEmit && vite build` olduğu için `npm run build` hiç başlamıyor. `npm.cmd run lint` temiz. Masaüstü tarayıcı, fiziksel cihaz, iki oturum ve üretim deploy ölçülmedi; aşağıdaki doğrulamaların tamamı **kaynak okuması** düzeyindedir. Kod tamamlanmadan "geçti" demiyorum; doğru ifade **"kaynakta doğrulandı, tarayıcı/cihaz ölçümü bekliyor"**.

### Kaynakta doğrulananlar (imza değil)

1. **Masaüstü ızgara.** `workspace.css:1483-1490` `.dm-page { grid-template-columns: var(--rail-w) 320px minmax(0,1fr) }`, `height/min-height:100dvh`, `overflow:hidden`; `tokens.css:42` `--rail-w:72px`. Sütunlar `:1493-1515` ile `.server-rail` → 1, `.dm-list-panel` → 2, `.dm-chat` → 3'e sabitlenmiş, `min-width:0` var. 1280/900'de üç kolon; 1180px altında yalnızca `/app` üye kolonu gizlenir (`:2097-2101`), DM etkilenmez.
2. **1px ayırıcılar.** `.server-rail:47` ve `.dm-list-panel:1533` `border-right:1px solid var(--border)`; başlıkta `:1545` yatay 1px. Kalınlık temadan bağımsız token.
3. **Ray görsel dili.** `workspace.css:1517-1525` DM'de sunucu ikonları ve `img` squircle (`--radius-lg`), aktif rozet daire (`:50%`); genel rayda sunucu daire (`:98-100`). Bilinçli ayrım korunmuş.
4. **Sunucu seçimi / geri dönüş.** `DirectMessagesPage:165-168` `localStorage['vyrara.server.<uid>']=<id>` + `navigate('/app',{replace:true})`; `AppShell.tsx:30-32,70-72` aynı anahtarı okur, geçersiz id'de ilk sunucuya düşer. `InvitePage.tsx:42` aynı sözleşmeyi kullanıyor.
5. **"+" sunucu oluşturma.** `DirectMessagesPage:170-173` `createServer()` + `loadServers()`; `navigate` yok → sayfa `/dm`'de kalır. Modal `Overlay` üzerinden (focus trap bkz. 11).
6. **DM dedupe ve eski kimlik koruması.** `DirectMessagesPage:97-119` arkadaş değişiminde `setMessages([])`, yeni `dmId` gelene kadar `handleSend` `:142` no-op; `:106-108` ve `:146-148` `id` bazlı dedupe; cleanup `alive=false` + `unsubscribe?.()`.
7. **Realtime kanal temizliği.** `social.ts:223-244` `filter: dm_channel_id=eq.<id>`, dönen temizleyici `supabase.removeChannel(channel)` çağırıyor; yapılandırılmamışsa no-op. Zincir kaynakta tamam.
8. **İsteklerde busy kilidi.** `DirectMessagesPage:297-326` kabul/ret düğmeleri `disabled={busy}`; `run()` `:126-139` tek seferlik `setBusy` + refresh.
9. **İki sekme dil senkronu.** `useI18n.ts:41-48` `storage` olayı `vyrara.language` için dinleniyor, `next === current` ise `apply()` `:30` sessiz kalıyor; `<html lang>` `:29` yazılıyor. Kod var, tarayıcı ölçümü yok.
10. **Görsel kırpma / red.** `storage.ts:11-16` hedefler **1360×480 (17:6)** ve **512×512**, WebP **0.86**; `:18-25` MIME + **5 MB** doğrulaması (`>` ile tam 5 MB geçer); `:59-74` WebP dönmeyen blob reddedilir, orijinale düşme yok; `:77-108` merkezden cover kırpma, `finally` içinde `source.close()`.
11. **Önizleme temizliği ve hata.** `AvatarUpload.tsx:25-38,56-62` object URL revoke, `input.value=''`, hata `role="alert"` (`:107-111`).
12. **Erişilebilirlik altyapısı.** `Overlay.tsx:30-71` portal + `role="dialog"` + `aria-modal` + Escape + dış tıklama + focus trap + scroll kilidi + odak geri dönüşü; `DirectMessagesPage:158-163` Enter ile gönderim (Shift+Enter hariç).

### Senaryolar — given / when / then

Her senaryoda **matris** sabit: **1280 · 900 · 768 · 420 · 375 · 320 px** × **TR + EN** × **dark + light**. Masaüstü kırılmaları 1280/900, mobil kırılmalar 768/420/375/320. "Durum" satırı imza değildir; kaynak doğrulaması ile tarayıcı ölçümünü ayırır.

**S1 — Derleme: tsc + lint + build temiz.**
Given: çalışma kopyası b0.0.6, Kai/Rex/Nova paralel düzeltme ortasında, bağımlılıklar kurulu. When: `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build` sırayla çalıştırılır. Then: üçü de çıkış kodu 0 verir; modül sayısı önceki 114'ten aşağı düşmez; 500 kB chunk uyarısı bilgilendirme olarak kalır; her dil/temada konsol hatası yoktur. **Durum:** lint temiz; tsc **3 hata** → `social.ts:61` `FriendView` cast'i (`as FriendView` array→tek nesne), `:83-84` `row.requester?.display_name / username` gömülü ilişki tipi. Build çalışmadı. **Matris:** derleme ekran genişliğine bağlı değil; aynı paket 6 kırılmada yüklenmeli. **Sahip: Rex** (şema/tip, `database.ts` + gömülü select sözleşmesi) → **Kai** onayı → Echo yeniden ölçer.

**S2 — 1280px: 72 / 320 / esnek kolon, taşma yok, 1px ayırıcılar.**
Given: onaylı oturum, `/dm`, 1280px, TR, dark; en az bir arkadaş ve bir sunucu var. When: sayfa açılır ve `scrollWidth`/`getBoundingClientRect()` okunur. Then: ray **72px**, liste **320px**, sohbet kalan genişlik; ray–liste ve liste–sohbet arasında **1px** `--border`; `documentElement.scrollWidth === innerWidth`; uzun kullanıcı adları `text-overflow:ellipsis` ile kırpılır. 900px'de aynı üç kolon korunur; 768 ve altında tek kolona geçiş S11'e devredilir. TR/EN başlıklar `t()` ile; dark/light ayırıcı rengi `--border` token'ından gelir, kalınlık değişmez. **Durum:** CSS kaynakta doğrulandı; 1280/900 tarayıcı ölçümü bekliyor. **Sahip: Nova** (yalnızca mobil kırılma B2'de); masaüstü için açık bulgu yok.

**S3 — DM evi (marka) aktif: mavi zemin + asit halka, tıklayınca aktif sohbet kapanır.**
Given: A ile sohbet açık, `dmId_A` dolu, mobilde `data-view='chat'`. When: rayın en üstündeki Vyrara logosuna tıklanır. Then: düğme `is-active` alır → `.server-rail__brand.is-active` mavi zemin, `::after` asit halka, `::before` asit rozet (`workspace.css:185-213`); `setActive(null)` + `dmId=null` + mesajlar temizlenir; mobilde `data-view='list'`. 1280/900'de sohbet boş ekrana döner, 768/420/375/320'de liste görünür; TR/EN'de `dm.serverHome` etiketi, dark/light'ta halka kontrastı korunur. **Durum/B4:** CSS var ama bağlanmamış — `ServerRail.tsx:23-31` markada sabit `className="server-rail__brand"` (asla `is-active` yok), `DirectMessagesPage:188` `onHome={() => undefined}` → tıklama **hiçbir şey yapmıyor**; `activeServerId={null}` (`:185`) nedeniyle hiçbir ray düğmesinde `aria-current="true"` oluşmuyor. **Sahip: Kai** (bileşen + `dm.serverHome` anahtarı) + **Nova** (aktif halka dark/light kontrastı).

**S4 — Sunucu ikonu seçimi: localStorage, /app yönlendirmesi, geri dönüşte /dm.**
Given: user id `U`, rayda en az iki sunucu, kayıtlı `vyrara.server.U` yok. When: ikonlardan birine tıklanır, sonra tarayıcı geri tuşuyla/`navigate('/dm')` geri dönülür. Then: `localStorage['vyrara.server.U'] = <id>` yazılır; `replace:true` olduğu için geçmişte `/dm` kalır; `/app` açılınca `AppShell` kayıtlı id'yi seçer, kayıtlı id artık yoksa ilk sunucuya düşer; `/dm`'e dönünce ray aynı ikonlarla yeniden görünür. 1280/900 dikey ray, ≤768 yatay ray (S11/B3); TR/EN'de `title/aria-label` `t('dm.servers')` üzerinden, dark/light'ta seçili ikon `is-active` kontrastı. **Durum:** kaynakta doğrulandı, yönlendirme zinciri tarayıcıda ölçülmedi. **Sahip: Kai** (kontrat/sözleşme); bulgu yok, Faz 6 ölçümü.

**S5 — "+" sunucu oluştur: modal, yeni ikon rayda, sayfa /dm'de kalır.**
Given: `/dm` açık, kullanıcı oturumlu, `CreateServerModal` kapalı. When: "+" tıklanır, modal 2–80 karakterlik adla gönderilir; Escape ile de kapatma denenir. Then: `Overlay` açılır (focus trap, Escape, scroll lock); `createServer()` sonrası `loadServers()` yeni ikonu rayın sonuna ekler; URL **`/dm` olarak kalır** (`handleCreateServer` içinde navigate yok); yeni sunucuya tıklanınca S4 zinciri çalışır. 1280/900'de dikey rayda ikon, 768/420/375/320'de yatay rayda ikon görünmeli (şu an B3 nedeniyle mobil ray yok); TR/EN'de `dm.createServer`, dark/light'ta modal blur + `--danger` kullanımı. **Durum:** `/dm`'de kalma ve modal altyapısı kaynakta doğrulandı; yeni ikonun mobilde görünürlüğü B3, modal metinleri B7. **Sahip: Nova** (mobil ray) + **Kai** (metin kontratı).

**S6 — Arkadaş seçimi + hızlı geçiş: eski dmId ile gönderim olmaz, Realtime dedupe.**
Given: A ve B arkadaş, A ile sohbet açık (`dmId_A`), B mesajı yazıldı. When: B'ye tıklanır (veya `?user=b` ile sayfa açılır), 20 ms içinde A'ya geri dönülür; hızlıça üç kez gönderim denenir. Then: her geçişte `setMessages([])`, `alive=false` + `unsubscribe?.()`, yeni `dmId` gelene kadar gönderim no-op; aynı `id` iki kez gelirse liste iki satır olmaz; `?user=` yalnızca `friends` yüklendikten sonra eşleşir (`refresh:76-83`). 1280/900'de sohbet paneli anında değişir; ≤768'de `data-view` 'chat'→'list'→'chat' (B2 nedeniyle şu an kırık); TR/EN'de arama `toLocaleLowerCase('tr')`, dark/light'ta aktif satır vurgusu. **Durum:** dedupe/koruma kaynakta doğrulandı; iki oturumlu gerçek geçiş A1. **Sahip: Nova** (B2) + **Kai** (`?user=` sözleşmesi).

**S7 — DM Realtime: iki oturum, kanal değişiminde unsubscribe / removeChannel (gerçek teslim Faz 6).**
Given: A ve B ayrı tarayıcı oturumunda aynı `dm_channel`, ikisi de onaylı. When: A mesaj gönderir; B başka arkadaşa geçer veya sekmeyi kapatır. Then: INSERT olayı `dm_channel_id=eq.<id>` filtresiyle B'ye düşer, `id` dedupe edilir; B kanal değiştirince `DirectMessagesPage:116-119` cleanup → `social.ts:241-243` `removeChannel` çağrılır; eski kanala gelen geç olay `alive=false` ile yok sayılır. 1280/900 ve 768/420/375/320'de aynı abonelik yaşam döngüsü; TR/EN mesaj içeriği aynı, dark/light `is-own` kenarı. **Durum:** kod zinciri kaynakta doğrulandı; **gerçek teslim, gecikme, RLS ve çift oturum Faz 6'da ölçülmedi** (A1, A5). **Sahip: Rex** (realtime publication/RLS) + **Kai** (abonelik sözleşmesi) + Echo ölçümü.

**S8 — İstek kabul/ret: satır içi, busy disable, gerçek durum noktası.**
Given: addressee `U`'ya gelen bekleyen istek, satır içi ✓/✕ düğmeleri. When: kabul (veya ret) düğmesine tıklanır, ardından 100 ms içinde ikinci kez tıklanır. Then: ilk tıklamada `busy=true`, iki düğme de disabled; `respondFriendRequest` `status` günceller, upsert idempotent (`social.ts:133-153`); `refresh()` satırı listeler; durum noktası isteğin **gerçek** `status` alanından gelir. 1280/900'de satır geniş, ≤768'de 44px hedefler (`:2278-2281`), TR/EN `friends.accept/reject`, dark/light `--danger` ikonu. **Durum/B8:** busy kilidi kaynakta doğrulandı; `DirectMessagesPage:290` istek avatarına **`status-online` sabit** verilmiş — `RequestView.status` render'da kullanılmıyor, gerçek durum noktası yok. **Sahip: Kai** (gerçek durum bağlantısı) + **Nova** (nokta görünümü).

**S9 — TR/EN: yeni anahtarlar, `<html lang>`, iki sekme dil senkronu.**
Given: `tr.ts` / `en.ts` eşleşiyor (önceki tur 108/108; bu turda yeni anahtar **eklenmedi**), A ve B sekmesi açık, ikisi de TR. When: A'da 🇬🇧 seçilir; B yenilenmeden ve yenilendikten sonra okunur; `/dm` her iki dilde taranır. Then: `dm.backToFriends`, `dm.usernamePlaceholder`, `dm.emoji`, `dm.messageLabel`, `dm.servers`, `dm.serverHome`, `dm.createServer`, `dm.error*` ve `status.group*` anahtarları **iki sözlükte de** bulunur; gömülü TR metin kalmaz; `<html lang>` ve tüm abonentler iki sekmede aynıdır; yenilemede dil korunur. **Durum/B7:** bu anahtarların **hiçbiri sözlükte yok**; gömülü metinler: `DirectMessagesPage:228` `placeholder="kullanici_adi"`, `:412` `title/aria-label="Emoji seç"`, `:425` `aria-label="Mesaj"`, `:339` mobil geri düğmesi `t('shell.mobileChannels')` (yanlış anahtar), `ServerRail:22,26,27,58,59` "Sunucular / Direkt mesajları aç / Sunucu oluştur"; hatalar `errors.generic` ile geçiştiriliyor. `useI18n.ts:41-48` storage listener kaynakta doğrulandı, iki sekme tarayıcı ölçümü bekliyor. **Matris:** 6 kırılma × 2 dil × 2 tema; özellikle 320px'de uzun İngilizce etiketlerin taşmaması. **Sahip: Kai** (tek sahip: `tr.ts`, `en.ts`, bileşenlerde `t()` bağlantısı).

**S10 — Dark/light: token inversiyonu, kontrast, layout zıplaması yok.**
Given: `/dm` açık, tema dark; dil TR iken ve EN iken ayrı ayrı. When: Ayarlar → Görünüm'de light seçilir, sayfa yenilenir ve sekme arka plandan geri döner. Then: `--bg-base`, `--bg-surface`, `--border`, `--accent-electric`, `--accent-acid` tersine döner; metin/arka plan kontrastı okunur; kolon genişlikleri (72/320/esnek) temadan bağımsız olduğu için **layout zıplaması olmaz**; `<html data-theme>` doğru, kapalı modalda tercih yazılmaz (`preferences.ts` bootstrap). 1280/900/768/420/375/320'nin tamamında aynı token davranışı; TR/EN ile çapraz 24 kombinasyon. **Durum:** token yapısı ve bootstrap kaynakta doğrulandı; görsel kontrast ölçümü yapılmadı. **Sahip: Nova** (token/kontrast) + **Kai** (bootstrap).

**S11 — Mobil: ≤768px yatay sunucu rayı, `data-view` list↔chat, tek kolon, 44px, scrollWidth = innerWidth.**
Given: `/dm`, 768 / 420 / 375 / 320 px, TR + EN, dark + light. When: arkadaş seçilir → sohbet, geri düğmesi → liste; ray yatay kaydırılır; tüm düğmelerin hit alanı ölçülür. Then: ray **yatay** (`server-rail--horizontal`) ve kaydırmalı kalır; ızgara tek kolon; `data-view='list'` liste + gizli sohbet, `data-view='chat'` sohbet + gizli liste; her hedef ≥44px; `documentElement.scrollWidth === innerWidth` (yatay taşma yok). **Durum/B2+B3 — bloklayıcı:** `workspace.css:2284-2307` mobil kurallar `.dm-page__sidebar`, `.dm-page__chat`, `.dm-page__head` sınıflarını hedefliyor; gerçek DOM `.dm-list-panel`, `.dm-chat`, `.chat-pane__head` (`DirectMessagesPage:182,191,334,335`) → `data-view` kuralları **hiç tetiklenmiyor**. Ayrıca `:1501-1515` masaüstü `grid-column:2 / 3` atamaları tek kolon ızgarada 2. ve 3. sütunları oluşturuyor → yatay taşma riski. `ServerRail` çağrısında `layout` prop'u verilmiyor (`:183-189`), varsayılan `vertical`; `:2111` `.server-rail--vertical { display:none }` → **mobilde ray tamamen kayboluyor**, yatay ray yok. 420px'de `.dm-page__head` ince ayarı (`:2363`) de etkisiz. **Sahip: Nova** (CSS seçicileri + tek kolon) + **Kai** (`layout="horizontal"` prop'u). Bu olmadan S3–S5'in mobil kolu doğrulanamaz.

**S12 — Boş veri: sunucu / arkadaş / istek / mesaj yok — somut boş metinler.**
Given: yeni onaylı hesap, `servers=[]`, `friends=[]`, `requests=[]`, mesaj yok; 1280/900 ve 768/420/375/320; TR + EN, dark + light. When: `/dm` açılır, arkadaş seçilmeden sohbet paneli okunur. Then: sunucu rayı yalnızca marka + "+" gösterir; arkadaş listesi `friends.noFriends` → "Henüz arkadaşın yok."; istekler için `friends.noRequests` → "Bekleyen istek yok." somut metni görünür; sohbet `dm.title` + `dm.empty` → "Henüz sohbet yok. Bir arkadaş seç ve başla."; seçili arkadaşın mesajı yoksa `dm.empty` kısa varyantı. Boş durumlarda `role="status"` notice görünmez, yükleme göstergesi asılı kalmaz. **Durum/B9:** `DirectMessagesPage:283` istek bloğu `requests.length > 0` koşuluyla render ediliyor → `friends.noRequests` **hiçbir zaman gösterilmiyor**; arkadaş/mesaj metinleri kaynakta var. **Sahip: Kai** (metin + render koşulu) + **Nova** (boş durum görünümü).

**S13 — Profil görseli: Ayarlar → Profil → 512×512 avatar ve 17:6 banner yükleme.**
Given: Ayarlar modalı açık, Profil sekmesi, elde 512×512 PNG avatar ve 1200×1200 kare PNG banner, oturum `U`. When: iki `AvatarUpload` alanından sırayla dosya seçilir; önizleme kutusu ve profil önizlemesi screenshot ile ölçülür. Then: avatar **512×512** 1:1, banner **1360×480** (17:6) merkezden kırpılır; çıktı `image/webp` (0.86), kutuya `object-fit:cover` ile sığar, taşma/gerdirme yok; 5 MB + 1 byte ve PDF/SVG red edilir (`role="alert"`); yükleme bitince görsel **anında profil önizlemesinde** görünür. 1280/900'de modal ~%67 genişlik, ≤768/420/375/320'de modal kaydırması ve görsel kutusu taşması olmaz; TR/EN'de `settings.avatar/banner`, dark/light'ta kutu kontrastı. **Durum/B6:** kırpma, WebP, MIME/5 MB red ve URL yazımı kaynakta doğrulandı (`storage.ts`, `SettingsModal:116-131`); ancak bileşenin kullandığı `.upload-drop__preview` sınıfı `overlay.css`'te **hiç tanımlı değil** — `object-fit:cover` yalnızca eski `.upload-preview__thumb img` (`:1401-1405`) ve `.profile-preview__avatar img` (`:1090-1094`) için var. 512×512 / 1360×480 `<img>` doğal boyutta kabadan taşar. Küçük verim borcu: `AvatarUpload:47` ve `uploadImage()` içinde aynı dosya iki kez kırpılıyor. **Sahip: Nova** (CSS + önizleme kutusu) + **Kai** (state zinciri).

**S14 — Profil görünürlüğü: avatar user panel, üye listesi, mesajlar, DM listesi, profil modalı; yoksa harf fallback.**
Given: `profiles.avatar_url` dolu bir kullanıcı ve `avatar_url=null` bir kullanıcı, 1280/900 + 768/420/375/320, TR/EN, dark/light. When: `/app` user paneli, üye listesi, kanal mesajları; `/dm` arkadaş satırları, istek satırları, mesaj balonları; kullanıcıya tıklayınca profil modalı açılır. Then: **beş yüzeyin tamamında** daire `<img src=avatar_url alt="">` + `object-fit:cover`, görsel yoksa ilk harf fallback; durum noktası avatarın dışında kalır; 44px hit alanı bozulmaz. **Durum/B5 — bloklayıcı görünürlük:** şu an yalnızca `ProfileModal.tsx:93-94` `<img>` render ediyor. `ChannelSidebar.tsx:191`, `MemberList.tsx:95`, `ChatPanel.tsx:191`, `DirectMessagesPage.tsx:271,290,388`, `UserProfileModal.tsx:70` **yalnızca harf** gösteriyor. Veri tarafı hazır (`AuthProvider.tsx:10`, `workspace.ts:42`, `social.ts:38`, `server-settings.ts:14` alanı seçiyor) → şema değişikliği gerekmiyor. **Sahip: Kai** (bileşen render'ı) + **Nova** (daire kırpma/stil); Rex yalnızca doğrulayıcı.

**S15 — Erişilebilirlik: aria-label/title, aria-current, modal focus trap, Enter ile gönderim.**
Given: klavye/ekran okuyucu kullanıcısı, `/dm` açık, bir arkadaş seçili, modal kapalı. When: Tab ile ray → liste → sohbet gezilir, "+" modalı açılır/kapanır, mesaj alanında Enter ve Shift+Enter basılır. Then: tüm ikon düğmelerde `aria-label`/`title` **dile göre** gelir; aktif ray öğesinde `aria-current="true"`; modalda odak panel içinde kalır, Escape kapatır, odak tetikleyiciye döner; Enter gönderir, Shift+Enter satır ekler; notice `role="status"`, hata `role="alert"`. 1280/900 ve ≤768'de aynı sıra; TR/EN etiketler, dark/light odak halkası kontrastı. **Durum:** focus trap/Enter/notice kaynakta doğrulandı; `aria-label` ve `aria-current` B4/B7 nedeniyle kısmen kırık (gömülü TR metinler, `activeServerId={null}`), mobil geri düğmesi yanlış etiket (`t('shell.mobileChannels')`). **Sahip: Kai** (kontrat) + **Nova** (odak halkası).

### Bulgu → sahip tablosu

| #   | Bulgu                                                          | Sahip               | Beklenen düzeltme                                                                                                   |
| --- | -------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| B1  | 3 TS hatası, build kırık (`social.ts:61,83,84`)                | **Rex** + Kai onayı | Gömülü select tiplerini `database.ts` şemasından türet; `as FriendView` cast'ini kaldır                             |
| B2  | Mobil CSS sınıfları DOM ile uyumsuz, `data-view` tetiklenmiyor | **Nova**            | `.dm-page__sidebar/chat/head` → `.dm-list-panel/.dm-chat/.chat-pane__head`; 2./3. sütun atamalarını ≤768'de sıfırla |
| B3  | ≤768'de yatay sunucu rayı yok (vertical gizleniyor)            | **Nova** + Kai      | `<ServerRail layout="horizontal">` + yatay ray için tek kolon satırı                                                |
| B4  | DM marka evi aktif değil, tıklama no-op, `aria-current` yok    | **Kai** + Nova      | `is-active` bağla, `onHome` aktif sohbeti kapatacak, `dm.serverHome` anahtarı                                       |
| B5  | Avatar 5 yüzeyde görünmüyor, yalnızca profil modalında var     | **Kai** + Nova      | User panel / üye listesi / mesaj / DM listesi / kullanıcı modalına `<img>` + harf fallback                          |
| B6  | `.upload-drop__preview` CSS yok → görsel kaba sığmıyor         | **Nova**            | Kutuya `object-fit:cover`, sabit oran (1:1 / 17:6), taşma yok; çift kırpma notu                                     |
| B7  | Yeni i18n anahtarları yok, gömülü TR metinler var              | **Kai**             | 9 anahtar grubunu tr/en'ye ekle, bileşenleri `t()`'ye bağla; `dm.error*` hata mesajları                             |
| B8  | İstek durum noktası `status-online` sabit                      | **Kai** + Nova      | Gerçek `status` değerinden nokta; `status.group*` kontratı                                                          |
| B9  | `friends.noRequests` hiç render edilmiyor                      | **Kai** + Nova      | Boş istek durumunda somut metin göster                                                                              |

### Açık / dış devir (ayrı tutuldu, "geçti" değil)

1. **Gerçek kullanıcıyla iki oturum DM/Realtime E2E ölçülmedi.** Kodda abonelik/dedupe/cleanup zinciri var; iki oturumda teslim, gecikme, kanal değişiminde gerçek `removeChannel` ve `id` dedupe Faz 6'da ölçülecek. **Sahip: Rex + Echo.** Geçmiş signup **429** kotası engeli korunuyor.
2. **Fiziksel 375 / 320 px cihaz ölçümü yok.** 44px hit alanları, yatay ray kaydırması, `scrollWidth = innerWidth`, modal kaydırması ve güvenli alan (`env(safe-area-inset-*)`) gerçek cihazda bakılmadı. Kod/CSS düzeyi doğrulama var, cihaz yok. **Sahip: Nova + Echo.**
3. **500 kB chunk uyarısı.** 114 modül civarında tek JS paketi büyümeye devam ediyor; kod bölme yapılmadı, ilk yükleme süresi ölçülmedi. Uyarı hata değil ama b0.0.2'den taşınıyor. **Sahip: Pulse + Nova.**
4. **Vercel production deploy.** b0.0.6 paketi üretimde ölçülmedi; SPA rewrite/env zinciri önceki sürümlerden korunuyor ama yeni deploy'un bu kodu taşıdığı doğrulanmalı. **Sahip: Pulse.**
5. **Supabase SQL'in canlı uygulanması yapılmadı.** `supabase/schema.sql` Rex'in çalışma kopyasında değişiklik taşıyor; **bu makinede Supabase CLI/token olmadığı için migration uygulanamadı**. Şema–tip eşleşmesi kaynakta varsayıldı, canlıda doğrulanmadı. **Sahip: Rex** (CLI/token erişimi olduğunda) → Echo doğrular.
6. **Tarayıcı ölçüm matrisi + iki sekme dil senkronu.** 1280/900/768/420/375/320 × TR/EN × dark/light kombinasyonlarının hiçbiri bu turda tarayıcıda görülmedi; `useI18n` storage listener kodda var ama iki sekme davranışı ölçülmedi. **Sahip: Echo** (Kai/Nova düzeltmelerinden sonra).

### Devir sırası

**Rex** (B1 tip/şema + A5 canlı SQL) ve **Kai** (B4/B5/B7/B8/B9 bileşen + i18n kontratı) paralel → **Nova** (B2/B3/B6 CSS, mobil tek kolon ve önizleme kutusu) → **Echo** 15 senaryoyu 6 kırılma × 2 dil × 2 temada yeniden ölçer, "geçti" imzasını ancak o zaman atar. **Pulse** A3/A4 için production doğrulamasını ayrı yürütür. Kod düzeltmesi bana ait değil; rapor ve yönlendirme bu dosyada.

### DM arayüz cila kaydı (b0.0.6 · 30.11.2026)

Bu alt başlık **yeni bir sürüm açmaz**: arayüz cilası b0.0.6'nın içine kaydedildi. `version.ts:2,8` `APP_VERSION='b0.0.6'` / `RELEASE_DATE='2026-11-30'`, npm `0.0.6-beta` sabit; `version.ts`, `updates.ts`, `package.json` / `package-lock.json` **dokunulmadı**, güncelleme notlarına yeni kayıt **eklenmedi** (karar: şimdilik sürüm yükseltmeye gerek yok). Aşağısı kaynak doğrulamasıdır; tarayıcı/cihaz ölçümü açık tutuldu.

**Geçenler (kaynakta doğrulandı):**

- **Üç kolon.** Sol ray her zaman görünür; sunucu tıklaması `localStorage['vyrara.server.<uid>']=<id>` yazıp `/app`'e `replace:true` ile gider (`DirectMessagesPage:169-172`), `ServerRail` seçimi `selectServer`'a bağlı. Orta panel: başlıkta marka + ad, "Arkadaş Ekle", arama, arkadaş listesi ve "Bekleyen İstekler"; sağda sohbet. Izgara `workspace.css:1584-1619`, 1px ayırıcılar `:1636,1648`.
- **Arkadaş ekleme inline.** Sekmeler kalktı; `.dm-add-friend.is-active` + `.dm-inline-form` (`:1671-1749`) açılır panel, kabul/red satır içi ve `disabled={busy}` kilidi. Kabul `friendships` + `dm_channels`'a idempotent upsert yazıyor (`social.ts:188-208`). `loadFriends` / `loadRequests` gömülü profil select'ini **tek istekte** çekiyor, `firstOf<T>` ile `any` sınırı kapalı, RLS korunuyor (`social.ts:85-143`).
- **Görsel dil (ilham alınan düzen).** Kişiler daire avatar + durum rozeti (`avatar--circle`, `status-*`), sunucular squircle (`--radius-lg`); aktif DM **mavi sol çizgi** (`.dm-list__item.is-active`, `:1957-1961`), mor yok; light/dark token uyumu; mobil `data-view` list↔chat korundu (`:2369-2430`). `?user=<username>` yalnızca arkadaşlar yüklendikten sonra eşleşip sohbete geçiriyor (`DirectMessagesPage:77-84`) — korundu.
- **Derleme.** `npx tsc --noEmit`, `npm run build` (**115 modül**), `npm run lint` temiz; 500 kB uyarısı bilgilendirme. Önceki "3 TS hatası / build kırık" notu paralel düzeltme öncesi durumdu; gömülü select tipleri kapanınca bu turda tekrar doğrulandı.

**Açıklar ("geçti" imzası yok):**

1. Gerçek oturumla **sunucu→DM→sunucu** geçişi, `vyrara.server.<uid>` kalıcılığı ve geri tuşu zinciri tarayıcıda ölçülmedi — kod tamam, ölçüm yok.
2. **Fiziksel mobil cihaz** (375 / 320px) ölçümü yok: 44px hedefler, yatay ray kaydırması, `scrollWidth = innerWidth`, `env(safe-area-inset-*)`.
3. **500 kB** tek paket uyarısı taşınıyor; kod bölme ve ilk yükleme süresi ölçülmedi.
4. **Vercel production** deploy'u bu cila kodunu taşıyor mu doğrulanmadı (SPA rewrite / env zinciri geçmişten korunuyor).
5. İki oturumlu **Realtime** teslim / gecikme ve kabul sonrası çift oturum yansıması bu turda yeniden ölçülmedi (A1 / A5 açık).

**Kenar durumları (kaynak okuması):**

1. **Sunucu yokken ray.** `servers=[]` → ray yalnızca marka + "+" + ayırıcı; orta panel `friends.noFriends`, sohbet `dm.empty`. `loadWorkspace` üyelik filtresiyle boş dönebilir (`workspace.ts:85-91`); tarayıcıda bakılmadı.
2. **`?user=` geçersiz kullanıcı.** `handle` arkadaşlar arasında bulunamazsa `setActive` çağrılmaz, `list` görünümünde kalınır; hata veya boş sohbet açılmaz (`DirectMessagesPage:77-84`).
3. **Arkadaş isteği zaten var.** Aynı kullanıcıya ikinci istekte `23505` yakalanır, "Bu istek zaten var." notice düşer; form `busy || !username.trim()` ile devre dışı (`social.ts:164-167`, `DirectMessagesPage:254`).
4. **375px'de `data-view`.** Kök `data-view={mobileView}`; arkadaş tıklaması / `?user=` → `chat`, başlıktaki geri düğmesi → `list`; CSS `[data-view='list'|'chat']` `.dm-list-panel` / `.dm-chat` üzerinde tetiklenir, `.dm-mobile-rail` ≤768px'de görünür, dikey ray gizli (`:2375-2430`). Gerçek cihaz açık (madde 2).
5. **İki sekme.** Dil: `vyrara.language` storage olayı dinlenir, `next === current` ise sessiz kalınır; A'da TR→EN B'ye yenilenmeden yansır (kodda doğrulandı, canlı ölçüm açık). Sunucu: anahtar `<uid>` ile suffixlendiği için iki oturum çakışmaz.
6. **Aynı isteğe tekrar kabul.** `respondFriendRequest` güncelleme 0 satır döndürürse "Bu istek bulunamadı veya zaten yanıtlandı."; upsert'ler `ignoreDuplicates` ile idempotent, RLS UPDATE yetkisi aranmaz (`social.ts:185-208`).

Sürüm b0.0.6 / 30.11.2026 / npm `0.0.6-beta` sabit; bu kayıt yalnızca arayüz cilası, yeni sürüm veya güncelleme notu değil. Son söz b0.0.6'ya ait.

— Echo

---

## b0.0.6 / Discord aşinalığı ve kalıcılık — 2026-11-30

Güncel sürüm **b0.0.6**, npm meta `0.0.6-beta`. `version.ts:2,8,11` → `APP_VERSION='b0.0.6'`, `RELEASE_DATE='2026-11-30'`, `PHASE='beta'`, `VERSION_LABEL='b0.0.6 · Beta'`; `updates.ts:11-27` en üstte "Discord aşinalığı ve kalıcılık" kaydı, **9 madde**. `package.json:4` `0.0.6-beta`, `README.md:11,126` b0.0.6 / 30.11.2026. Bu bölüm raporun en üstüne eklendi; b0.0.5 ve eski kayıtlar geçmiş olarak duruyor. Okunan kaynaklar: `lib/preferences.ts`, `App.tsx`, `hooks/useI18n.ts`, `context/AuthProvider.tsx`, `components/settings/SettingsModal.tsx`, `components/app/{MemberList,ChannelSidebar,ChatPanel}.tsx`, `lib/storage.ts`, `lib/status.ts`, `components/ui/AvatarUpload.tsx`, `version.ts`, `updates.ts`, `styles/*.css`.

**Özet: 14 kontrol geçti / 3 bulgu kaynakta doğrulanıp kapatıldı / 7 açık / 0 kritik.** "Çalışıyor" benim için yeterli değil: hangi sekme durumunda, hangi dilde, hangi temada çalıştığını sordum. Sekme yenilenme zincirinin kök nedeni kodda kesildi; üç ayrı katmanda (bootstrap / hydrate / form state) doğruladım. Yine de iki sekme arası canlı dil senkronu, gerçek kullanıcıyla upload–Realtime E2E, fiziksel mobil, 500 kB paket ve üretim deploy'u açık. Derleme sayıları ana oturumdan geldi; `dist/`'e yazmamak için build'i tekrar çalıştırmadım.

### Ölçülen ve doğrulanan (kaynak)

- **Sürüm tek kaynak.** `version.ts` → `updates.ts` → `README.md` → npm `0.0.6-beta`, tarih `2026-11-30`. Bu turda yeni bir çelişen sürüm kaydı görmedim; **tek istisna** `docs/AGENTS.md:7,93` hâlâ "Sürüm b0.0.5 / npm 0.0.5-beta" diyor — Kai/Pulse'a not (aşağıda açık madde 7). Kaynak dosyaların kendisi tutarlı.
- **Sekme yenilenme — kök neden.** Eski zincir: `App.tsx` içinde `useI18n()` + `useEffect(dataset)` → her yeniden render / `visibilitychange` tercihleri yeniden yazıyor → `onAuthStateChange` → `hydrate` → `loading=true` → `/waiting` görünüp `/app`'e sıçrama. Şimdi `src/lib/preferences.ts:28-51` `initPreferences()` **bir kez**, React state'i/abonelik/listener olmadan localStorage'ı okuyup `data-theme`, `data-density`, `data-reduceMotion`, `lang` değerlerini DOM'a yazıyor; `App.tsx:2,13-16` bunu **modül seviyesinde** çağırıyor. Yorum satırı `:13-15` bu kararı açıkça yazıyor.
- **i18n snapshot kararlı.** `useI18n.ts:14,22-41` tek modül `current` + `useSyncExternalStore`; `apply()` `:29-30` önce `<html lang>`'i yazar, **`next === current` ise geri döner** — aynı dilde 11 hook örneği gereksiz render almaz. `setLanguage` `:45-47` de aynı eşitlik kontrolünü yapıyor. Anahtar ve varsayılan `preferences.ts:6-19`'da; kopya yok.
- **Hydrate guard.** `AuthProvider.tsx:33-66` `hydrationRef`, `lastHydratedIdRef`, `hydrationPendingRef` üçlüsü: aynı kullanıcı id'sinde `setSession`/`readProfile` **tekrar edilmiyor**, devam eden ilk okuma bekleniyor ve yalnızca `loading` kapatılıyor (`:47-51`). `TOKEN_REFRESHED` / `USER_UPDATED` dalı `:87-91` loading'i açmadan session'ı güncelliyor. `:103-122` `profiles` UPDATE Realtime aboneliği `id=eq.<user>` filtreli, cleanup'da `removeChannel`.
- **Form state guard.** `SettingsModal.tsx:48-67` iki effect de `if (!open) return` ile başlıyor; profil alanları **yalnızca modal açılışında ve `profileId` değişiminde** dolduruluyor (`:58-67` eslint disable yorumu kasıtlı). Realtime alan güncellemeleri açık formu ezmiyor. `:75-81` tercih yazımı da yalnızca `open === true` iken yapılıyor — b0.1.0 regresyonu dönmedi.
- **Dört durum grubu.** `MemberList.tsx:11-33` `GROUP_KEYS = online/idle/dnd/invisible`, `groupOf()` kimlik eşlemesi; `GROUP_LABELS` TR/EN karşılıkları **ÇEVRİMİÇİ / BOŞTA / RAHATSIZ ETME / GÖRÜNMEZ** (EN: ONLINE / IDLE / DO NOT DISTURB / INVISIBLE). Sayaç `:60` (toplam) ve `:85` (grup bazlı); boş grup atlanıyor (`:76`). `status.ts:3-16` `STATUS_OPTIONS` ikon/etiket için tek kaynak. Discord resmi dört durum (Çevrimiçi / Boşta / Rahatsız Etmeyin / Görünmez) web'den doğrulandı; eşleme birebir. Küçük borç: grup başlıkları hâlâ düz metin, `MemberList.tsx:15-16`'da Kai'nin `t('status.group*')` TODO'su duruyor.
- **Arayüz cilası.** Kullanıcı satırı iki satırlık Discord düzeni: `MemberList.tsx:104-107` `strong` görünen ad + `small` `@kullanıcı`; durum rozeti avatarın **dışında** `:97-103` (`member-row__dot`) ve avatar harfi `:96`. Mesaj listesi `ChatPanel.tsx:183-206`: aynı yazar `is-grouped` (avatar gizli, `aria-hidden`, hover'da saat), kendi mesajı `is-own`; `workspace.css:937-981` hover/gruplama/kendi mesajı stilleri, `overlay.css:1500-1503` DM'de `is-own` mavi kenar, `overlay.css:1043` kapak 17:6 yorumu. DM sayfası aynı dilde cilalandı.
- **Görsel yükleme hattı.** `storage.ts:11-16` hedefler banner **1360×480 (17:6)** ve avatar **512×512**, WebP quality **0.86**; `:18-25` MIME + 5 MB doğrulaması; `:29-51` `createImageBitmap` başarısızsa `Image` + object URL fallback (her iki yolda `revokeObjectURL`); `:59-74` `toBlob('image/webp', 0.86)` blob tipi WebP değilse **reddeder — orijinale düşme yok**; `:77-108` merkezden cover kırpma, `finally` içinde `source.close()`; `:110-128` `<uid>/<prefix>-<uuid>.webp` yolu, public URL. `AvatarUpload.tsx:40-65` yükleme **öncesi** kırpılmış görselin önizlemesi, `:26-38` object URL sızıntısı temizliği, `:107-111` hata `role="alert"`. Public URL `SettingsModal.tsx:116-132` ile `profiles.avatar_url` / `banner_url` alanlarına yazılıyor, `refreshProfile()` + `profiles` Realtime aboneliği arayüze yansıyor.
- **Derleme.** `npx tsc --noEmit` temiz; `npm run build` **114 modül**; `npm run lint` temiz. 500 kB chunk uyarısı hâlâ bilgilendirme, hata değil (açık madde 3).
- **Canlı şema / storage.** MCP tarafında `avatars` bucket, owner-only RLS ve `profiles` realtime publication b0.0.5'te zaten uyguluydu; **bu turda yeni migration yok**, şema ile kaynak tutarlı. Bu yüzden "migration yapıldı" demiyorum.

### Geçenler (b0.0.6)

1. Sürüm kimliği ve tarih tek kaynak: `b0.0.6` / `2026-11-30` / npm `0.0.6-beta`, `updates.ts` 9 madde.
2. Tercih bootstrap'i React ağacının dışına taşındı (`preferences.ts:28-51`), `App.tsx:16` modül seviyesinde tek çağrı.
3. `useI18n.apply()` yalnızca gerçek dil değişiminde aboneleri tetikliyor; aynı dilde `<html lang>` yazımı render üretmiyor.
4. `AuthProvider` aynı kullanıcı id'sinde yeniden hydrate etmiyor; bekleyen ilk okumayı await edip `loading`'i kapatıyor.
5. `TOKEN_REFRESHED` / `USER_UPDATED` olayları `loading`'i yeniden açmıyor; F5/sekme dönüşünde `/waiting` sıçraması kodda kesildi.
6. `SettingsModal` form state'i modal açılışında ve profil id değişiminde dolduruluyor; Realtime alan güncellemeleri yazdığın metni bozmuyor.
7. Tercihler (dil + tema + yoğunluk + hareket) tek kaynaktan okunuyor; kapalı modalda varsayılan yazma yok.
8. Üye listesi dört Discord durumuna göre gruplanıyor; TR/EN grup başlıkları ve grup sayaçları var.
9. Arama `toLocaleLowerCase('tr')` ile hem görünen adı hem kullanıcı adını eşleştiriyor; filtre sonrası gruplar ve sayaçlar yeniden hesaplanıyor.
10. Kullanıcı paneli iki satırlık düzen; durum rozeti avatar dışında, ikon/renk `status.ts` + `status-*` sınıflarından geliyor.
11. Mesaj listesi hover / grouped / `is-own` vurgusu ve DM mavi kenar cilası yerinde.
12. Avatar ve banner Canvas ile hedef orana merkezden kırpılıyor (1:1 / 17:6), WebP 0.86 olarak kodlanıyor.
13. Yükleme öncesi önizleme ve object URL temizliği var; hata durumunda orijinal dosyaya düşme yok, net hata mesajı gösteriliyor.
14. Tip kontrolü, build (114 modül) ve lint temiz; yeni migration gerekmedi.

### Kapatılan bulgular (b0.0.6) — kaynak doğrulaması

Üç bulguyu "düzeltildi" bildirimine değil, satır satır kodu okuyarak kapattım:

1. **Sekme yeniden render → hydrate zinciri — KAPANDI (Kai).** Önce: `useI18n()` aboneliği ve `useEffect(dataset)` `App` içindeydi; her render tercihleri yeniden yazıyor, oturum akışını tetikliyordu. Şimdi: `preferences.ts:28-51` state'siz/bootstrap, `App.tsx:16` modül seviyesi çağrı, `useI18n.ts:30` eşitlik guard'ı. Üç kapı birlikte kapalı; tek başına hiçbiri yetmezdi.
2. **Aynı kullanıcıda yeniden okuma / loading açılması — KAPANDI (Kai).** Önce: `onAuthStateChange` her olayda `setLoading(true)` + `hydrate()` çağırıyordu. Şimdi: `AuthProvider.tsx:47-51` id eşitliği + `hydrationPendingRef` await, `:87-91` token/user olayları loading'siz. Kodda `/waiting` sıçramasına giden yol kalmadı.
3. **Açık formun Realtime ile sıfırlanması — KAPANDI (Nova devri tamam).** Önce: `profile` her güncellendiğinde alanlar `profile.*` ile eziliyordu. Şimdi: `SettingsModal.tsx:58-67` `[open, profileId]` bağımlılığı; aynı oturumda form korunuyor, farklı kullanıcıda sıfırlanması beklenen davranış.

Doğrulama düzeyi net olsun: **bunlar kaynak doğrulamasıdır.** `updates.ts:25` "QA: ... sekme arka plan senaryosu ölçüldü" diyor; ben bu turda tarayıcı ölçümü yapmadım. AGENTS.md'deki b0.0.6 senaryosu (sekmeyi arka plana alıp dönüş; **TR/EN × dark/light** tekrarı) hâlâ masaüstü tarayıcıda 4 kombinasyonla tekrarlanmalı — ölçümü gördüm demeden imza atmıyorum.

### Açık / Faz 6'ya devredilenler

1. **Gerçek kullanıcıyla Storage upload + Realtime E2E ölçülmedi.** Kırpma/WebP kodu ve canlı bucket/policy doğru; 5 MB üstü red, MIME dışı dosya, public URL'nin tarayıcıda açılması, başkasının klasörüne yazma denemesi ve iki oturumda `profiles.avatar_url/banner_url` Realtime yansıması gerçek oturumda ölçülmedi. Geçmiş signup **429** kotası engeli korunuyor.
2. **Fiziksel mobil cihaz ölçümü yok.** 375px/320px gerçek cihazda dört grup başlığı, iki satırlık üye paneli, 44px dokunma hedefleri ve 1180px altında gizlenen üye kolonunun `aria-pressed=true` kalması bakılmadı. Kod/CSS düzeyinde doğrulama var, cihaz yok.
3. **500 kB chunk uyarısı.** 114 modül, tek JS paketi büyümeye devam ediyor; kod bölme yok, ilk yükleme süresi ölçülmedi. Uyarı hata değil ama b0.0.2'den beri taşınıyor (Pulse + Nova).
4. **Vercel production doğrulaması.** b0.0.6 paketi üretimde ölçülmedi; SPA rewrite/env zinciri önceki sürümlerden korunuyor ama yeni deploy'un b0.0.6 kodunu taşıdığı tekrar kontrol edilmeli (Pulse).
5. **İki sekme arası canlı dil senkronu yok — yeni bulgu.** `useI18n.ts` `storage` olayı dinlemiyor; A sekmesinde EN seçilince B sekmesi yenilenene kadar eski snapshot'ı gösteriyor. Aynı dilde `apply()` guard'ı doğru çalışıyor ama bu, "diğer sekmeye yansımaz" anlamına geliyor. Yenileme sonrası doğru; canlı senkron isteniyorsa Kai'ye `storage` listener + guard'lı `apply()` işi. Küçük ama gerçek tutarsızlık.
6. **Grup başlıkları sözlükte değil — küçük borç.** `MemberList.tsx:17-22` `GROUP_LABELS` düz metin; `GROUP_KEYS` dörtlüsü doğru ama yeni metinler için i18n kontratına (`keyof typeof tr`) girmez. Kai TODO'su duruyor; iki dilde ekran taramasında `@` ön eki ve düz metin avı tekrarlanmalı.
7. **Doküman sürüm çelişkisi — yeni bulgu.** `version.ts` / `updates.ts` / `README.md` / `package.json` b0.0.6 iken `docs/AGENTS.md:7,93` hâlâ "Sürüm b0.0.5 / 29.11.2026 · npm 0.0.5-beta" ve "dördü de b0.0.5" diyor. Kod doğru, karar kaydı b0.0.6'dan bahsediyor ama sürüm satırı eski — Kai/Pulse, AGENTS.md'yi b0.0.6'ya çekmeli. Bu dosya benim sahipliğimde değil; dokunmadım.

### Kenar durumları (b0.0.6)

1. **Aynı sekmeyi arka plana alıp geri dönüş.** Given: oturum açık, `/app`, dil EN, tema light, profil okunmuş. When: sekme arka plana alınır, birkaç saniye sonra geri dönülür (`visibilitychange` / odak). Then: `initPreferences()` yeniden çalışmaz; `hydrate` aynı id'de `setSession`/`readProfile` yapmaz, bekleyen okumayı bekleyip `loading=false` yazar; `/waiting` görünmez, `/app` kalır. **Kaynakta doğrulandı**; 4 kombinasyonluk tarayıcı tekrarı açık (bkz. kapatılan bulgu 3 altındaki not).
2. **İki sekmede dil değişimi.** Given: A ve B aynı origin, ikisi de TR, A açık. When: A'da 🇬🇧 seçilir; B yenilenir ya da arka plandan döner. Then: B `readLanguage()` ile `localStorage='en'` okur, `<html lang='en'>` ve İngilizce sekmeler görünür; `apply()` eşit değerde listener tetiklemez. B **yenilenmeden** dil değişirse eski snapshot'ta kalır (açık madde 5) — bu senaryo "geçti" değil, "yenilemeyle geçti".
3. **Banner 17:6 dışı görsel.** Given: 1200×1200 kare PNG seçilir, `prefix='banner'`. When: `cropImage()` çalışır. Then: `scale = max(1360/1200, 480/1200) = 1.133`, `dy = (480-1360)/2 = -440` → üst/alt merkezden kırpılır, çıktı **1360×480 WebP**; gerdirme/boşluk yok. Kaynakta doğrulandı; gerçek yüklemede ölçülmedi.
4. **5 MB üstü dosya.** Given: 5 MB + 1 byte JPEG. When: `AvatarUpload.handleFile()` → `cropImage()` ilk satırda `validateImage()`. Then: "Dosya en fazla 5 MB olabilir." fırlatılır, `role="alert"` görünür, `busy` kapanır, `input.value=''`; bucket `5242880` ikinci kapı. Tam 5 MB geçer (`>` karşılaştırması, `storage.ts:22`).
5. **WebP dönüşüm hatası.** Given: tarayıcı `toBlob('image/webp')` yerine PNG döndürüyor ya da `createImageBitmap` görseli reddediyor. When: kırpma/encode çalışır. Then: ilk durumda `blob.type !== 'image/webp'` → "Görsel WebP olarak kodlanamadı."; ikinci durumda `Image` fallback devreye girer, o da başarısızsa "Görsel okunamadı…". **Orijinal dosyaya düşme yok**, geçici object URL revoke edilir, profil `UPDATE` çağrısına gidilmez.
6. **Profil Realtime güncellemesi açık formu bozuyor mu.** Given: Ayarlar → Profil açık, "Görünen ad" alanına yarım metin yazıldı, henüz kaydetmedi. When: başka oturumdan `profiles` UPDATE gelir (status/bio/avatar), `AuthProvider.readProfile()` yeni profili set eder. Then: `profileId` aynı olduğu için `SettingsModal.tsx:58-67` effect tetiklenmez; yazılan metin, seçili durum ve önizleme **korunur**. Farklı kullanıcıya geçişte (id değişimi) sıfırlanması beklenir. İki oturumlu canlı ölçüm açık.
7. **Token yenilemesi sırasında ekran.** Given: `/app` açık, `TOKEN_REFRESHED` olayı gelir (session nesnesi değişir, user id aynı). When: `onAuthStateChange` çalışır. Then: `:87-91` `setSession(current)` + `readProfile(id)`, **`setLoading(true)` yok**, hydrate guard'ına girilmez → loading ekranı yanıp sönmez.
8. **Arama grup adıyla eşleşmiyor.** Given: dört grup dolu, arama kutusuna `BOŞTA` yazılır. When: `MemberList` filtreler. Then: arama yalnızca `display_name` / `username` üzerinde `toLocaleLowerCase('tr')` ile çalışır (`MemberList.tsx:39-46`); grup başlığı eşleşmediği için sonuç yok, "Üye bulunamadı" notu düşer. Küçük UX beklenti farkı — kayıtlı, düzeltme gerekmiyor ama bilinmeli.
9. **Yükleme sonrası önizleme temizliği.** Given: önizleme object URL'i gösteriliyor, upload sırada. When: public URL döner, `onUploaded(url)` + `refreshProfile()` çalışır. Then: `releasePreview()` önizlemeyi revoke eder, `value` kalıcı public URL'e geçer; hata durumunda da `finally`/`catch` aynı temizliği yapar, sızan URL kalmaz.
10. **EN oturumda grup başlıkları.** Given: dil EN, üye listesi görünür. When: gruplar render edilir. Then: `GROUP_LABELS[key].en` → ONLINE / IDLE / DO NOT DISTURB / INVISIBLE; sayaçlar TR ile aynı. Grup başlıkları sözlükte olmadığı için `t()` üzerinden gelmiyor (açık madde 6) — metin doğru ama kontrat dışı.
11. **Kapalı modalda tercih yazımı.** Given: Ayarlar kapalı, `vyrara.theme='light'`, `density='compact'`. When: oturum yenilenir ya da profil Realtime güncellenir. Then: `SettingsModal` effect'leri `if (!open) return` ile yazmaz; `initPreferences()` localStorage'dan doğru değerleri okur, `data-theme='light'` korunur. b0.1.0 regresyonu geri gelmedi.

### Son söz (b0.0.6)

Sekme arka plana gidip geldiğinde artık üç kapı birden kapalı: tercihler React'e girmeden DOM'a oturuyor, aynı kullanıcı id'sinde profil yeniden okunmuyor, açık form Realtime ile ezilmiyor. Üye listesi Discord'un dört durumuna oturdu, avatar/banner kırpma ve WebP kodlaması "orijinale düşme" kaçışı olmadan çalışıyor; 114 modül, tip kontrolü ve lint temiz, yeni migration yok. Buna karşın "çalışıyor" cümlesini tek ekran için kurmuyorum: TR/EN × dark/light sekme dönüşü matrisini tarayıcıda görmedim, iki sekme arasında dil değişiminin yenilemesiz yansımadığını rapora yazdım, gerçek kullanıcıyla upload/Realtime E2E, fiziksel 375/320px cihaz, 500 kB paket ve Vercel üretim deploy'u duruyor. Kod düzeyinde **geçti** diyorum; "yayına hazır" imzasını gerçek oturum, gerçek cihaz ve üretim deploy'unu gördükten sonra atacağım. Sıradaki sahip: Kai (AGENTS.md sürüm satırı + iki-sekme dil senkronu kararı), Pulse (production doğrulaması), Nova (mobil 44px ve chunk cila). Ben ölçümü tekrar yaparım.

— Echo

---

## b0.0.5 / Kendi alanın, kendi ritmin — 2026-11-29

Güncel sürüm **b0.0.5**, npm meta `0.0.5-beta`. `version.ts` kaynağı `APP_VERSION='b0.0.5'`, `RELEASE_DATE='2026-11-29'`; `updates.ts` en üstte "Kendi alanın, kendi ritmin" kaydı var, **9 madde**. Bu bölüm raporun en üstüne eklendi; b0.0.4 ve eski kayıtlar geçmiş olarak duruyor. Okunan kaynaklar: `App.tsx`, `DirectMessagesPage.tsx`, `AppShell.tsx`, `MemberList`, `UserProfileModal`, `CreateChannelModal`, `ServerRail`, `ChatPanel`, `SettingsModal`, `AvatarUpload`, `lib/storage.ts`, `lib/workspace.ts`, `AuthProvider`, `i18n/{tr,en,index}.ts`, `useI18n.ts`, `styles/*.css`, `supabase/schema.sql`. Build/lint sayıları ana oturumdan geldi; `dist/`'e yazmamak için build'i tekrar çalıştırmadım.

**Özet (yeniden ölçüm): 17 kontrol geçti / 5 bulgu kaynak ve tarayıcıda doğrulanıp kapatıldı (5'i tam) / 5 açık / 0 kritik.** Önceki turda yazdığım "dil" ve "mobil DM" itirazlarının ikisi de düzeltildi; dil borcu da kapandı. Geriye gerçek kullanıcı ölçümü, mobil cihaz, paket boyutu ve üretim deploy'u kalıyor.

### Ölçülen ve doğrulanan (kaynak + şema)

- **Sürüm tek kaynak.** `version.ts` → `updates.ts` → arayüz rozetleri → npm `0.0.5-beta`, tarih `2026-11-29`. Dokümanlarda b0.0.5 ile çelişen yeni bir kayıt görmedim; `b0.1.0` yalnızca geçmiş Faz 2 kaydı olarak duruyor.
- **Storage migration (MCP `apply_migration`).** `avatars` bucket public, `file_size_limit = 5242880`, MIME `jpeg/png/webp/gif`; `storage.objects` RLS: `avatars_public_read` herkese okuma, `avatars_owner_insert/update/delete` `(storage.foldername(name))[1] = auth.uid()::text` ile kendi klasörüyle sınırlı. Şema idempotent (`on conflict`, `if not exists`).
- **Realtime publication.** `supabase_realtime` içinde `messages`, `dm_messages`, `friend_requests` ve artık **`profiles`**.
- **Polling kaldırıldı.** `WaitingPage` 8 sn ve `RequireApproval` 15 sn interval'leri kaynakta yok; `WaitingPage` yalnızca manuel "Durumu yenile" (`refreshProfile`) sunuyor. `AuthProvider` `profiles` UPDATE olayını `id=eq.<user>` filtresiyle dinliyor, `guards.tsx` yorumu bu zinciri anlatıyor.
- **Cache.** `workspace.ts` 30 sn TTL'li `Map`; `force=true` ile zorla okuma, `invalidateWorkspace()` yazma sonrası temizlik, beş paralel select, hata durumunda `emptyWorkspace()` + konsol.
- **Derleme.** `npx tsc --noEmit` temiz; `npm run build` **113 modül**; `npm run lint` temiz. 500 kB chunk uyarısı bilgilendirme, hata değil (bkz. açık madde 4).
- **Canlı migration.** Storage bucket/RLS ve Realtime publication migration'ları canlıya uygulandı; şema ile `supabase/schema.sql` tutarlı.
- **Tarayıcı ölçümü (ana oturum).** Ayarlar'dan 🇬🇧 seçilince `<html lang="en">`, sekmeler **Account / Profile / Appearance / Security / About**, `localStorage['vyrara.language']='en'`; yenileme sonrası dil `en` ve `vyrara.theme='light'` korundu. Profil sekmesinde **2 `.upload-drop`** ve **2 `input[type=file]`** görünür (avatar + banner). Konsol hatası/failed request bildirilmedi.

### Geçenler (b0.0.5)

1. **Yeni DM sayfası `/dm`.** `RequireApproval` altında, `/app`, `/app/*` ve `/invite/:code` korundu; `/__preview` yalnızca `import.meta.env.DEV`. Sunucu rayındaki Vyrara logosu (`onHome`) ve mobildeki çekmece logosu `/dm`'e yönlendiriyor.
2. **DM akışı.** Arkadaşlar / İstekler (sayı rozetli) / Ekle sekmeleri; Türkçe locale ile arama, kabul/red ikonlarında `aria-label`, `@` önekli `maxLength=20` kullanıcı adı alanı, `?user=<handle>` ile aktif arkadaş seçimi, 4000 karakter sınırı, Enter ile gönderim, emoji paneli, `id` üzerinden dedupe.
3. **DM Realtime.** `subscribeDmMessages()` `dm_channel_id=eq.<id>` filtresiyle INSERT dinliyor; unsubscribe artık yakalanıp cleanup'ta çağrılıyor, yarış için `alive` kontrolü var (düzeltme aşağıda, "Kapatılan bulgular" 3).
4. **Kullanıcı paneli.** `MemberList` araması, aktif/uzakta/çevrimdışı grupları, sayaç ve `status-*` halkaları; satır tıklaması `UserProfileModal`'ı açıyor. Modalda mesaj → `/dm?user=...`, arkadaş ekle, kendiyse "Profili düzenle" var.
5. **Kanal ve mesaj görünümü.** `CreateChannelModal` kategori seçimi/preset destekliyor; `ChatPanel` aynı yazarlı mesajları `is-grouped` ile gruplayıp avatarı gizliyor, hover dili ayrı; kanal panelindeki üst boşluk kaldırıldı (sürüm notu 2. madde).
6. **Ayarlar görünümü.** Siyah/Beyaz tema kartları, 🇹🇷/🇬🇧 dil seçici, avatar/banner `AvatarUpload` alanları; `vyrara.theme`, `vyrara.density`, `vyrara.reduceMotion`, `vyrara.language` localStorage anahtarları. b0.1.0'daki "kapalıyken varsayılan yazma" regresyonu kalktı: yazma yalnızca `open === true` iken, okuma mount'ta yapılıyor.
7. **i18n kontratı.** `tr.ts` **108 anahtar**; `en.ts` `satisfies Record<keyof typeof tr, string>` ile derleme zamanında aynı anahtarları zorunlu kılıyor; `TranslationKey = keyof typeof tr`; `useI18n` geçersiz/localStorage kapalı değerde `tr`'ye düşüyor.
8. **Davranış zinciri.** Onay Realtime ile düşünce `AuthProvider.readProfile()` → `isApproved` → `RequireApproval` yeniden render → `/waiting`'den `/app`'e geçiş kodda tamam; 15 sn bekleme yok.
9. **Sunucu kanalı.** `createServer()` sonrası `invalidateWorkspace()` + `loadWorkspace(force)`; yeni sunucu yazılı `genel` + sesli `genel-ses` ile açılıyor.
10. **Erişilebilirlik.** Yeni düğmelerde `aria-label`, `aria-current`, `role="status"`/`role="alert"`, `aria-expanded`, `role="switch"`/`aria-checked` mevcut; `Overlay` portal + focus trap + Escape + scroll kilidi önceki sürümlerden korundu.
11. **Dosya doğrulama.** `validateImage()` MIME ve 5 MB sınırını istemcide, bucket aynı sınırları sunucuda uyguluyor; yükleme yolu `<auth.uid()>/<prefix>-<timestamp>.<ext>`, public URL `getPublicUrl()` ile dönüyor.
12. **Kayıt doğrulaması.** `signUp()` görünen ad, kullanıcı adı deseni, 8 karakter şifre ve kullanıcı adı çakışması kontrollerini korudu; e-posta onayı ayrımı (`emailConfirmationRequired`) yerinde.
13. **Dil senkronu (düzeltme 1).** `useI18n.ts` artık modül seviyesinde tek `current` state + `useSyncExternalStore` kullanıyor; `apply()` dil, `<html lang>` ve localStorage'ı birlikte güncelliyor, 11 hook örneği aynı snapshot'ı okuyor. Tarayıcıda EN geçişi ve F5 sonrası kalıcılık ölçüldü.
14. **Mobil DM görünümü (düzeltme 2).** `DirectMessagesPage` kök elemanı `data-view={mobileView}` veriyor; arkadaş seçimi/`?user=` `chat`'e, başlıktaki geri düğmesi `list`'e döndürüyor. `.chat-pane__mobile-trigger` masaüstünde `display:none`, ≤768px'de `display:grid`; `workspace.css` `[data-view='list']` kuralları artık tetikleniyor.
15. **DM abonelik temizliği (düzeltme 3).** `let unsubscribe` yakalanıyor, cleanup `alive=false` + `unsubscribe?.()` çağırıyor; `alive` controlü ayrıca promise çözülmeden önce/sonra oluşan yarışı kapatıyor.
16. **Sunucu silme cache'i (düzeltme 4).** `handleServerDeleted()` artık `invalidateWorkspace(uid)` + `loadWorkspace(uid, true)` çağırıyor; import da kaynakta mevcut. 30 sn TTL'den bayat sunucu dönüşü kalktı.
17. **Karışık dil (düzeltme 5, kapandı).** `SettingsModal` sekmeleri `TranslationKey` `labelKey` ile `t()` kullanıyor; ana başlık ve ana butonlar, DM sekmeleri/arama/boş liste/gönder metinleri, DM boş ekranı (`t('dm.empty')`) ve arkadaşlık kaldırma başlığı/aria (`t('friends.remove')`) sözlüğe bağlandı. `ChatPanel`, `DirectMessagesPage` ve `DmModal` saat formatı `language === 'en' ? 'en-GB' : 'tr-TR'` kullanıyor. TR/EN anahtar eşleşmesi 108/108 korundu.

### Kapatılan bulgular (b0.0.5) — doğrulama turu

Önceki turda yazdığım beş bulgunun kaynağını yeniden okudum; beşi de tam olarak kapandı. "Düzeltildi" bildirimini değil, kodu ve ana oturumun tarayıcı ölçümünü baz alıyorum.

1. **Dil senkronu — KAPANDI (Kai).** Önce: her `useI18n()` ayrı `useState`, `<html lang>` yalnızca o örneğin effect'inde güncelleniyordu. Şimdi: `useI18n.ts:23-50` modül seviyesinde `current` + `listeners` + `useSyncExternalStore`; `apply()` `lang`, localStorage ve aboneleri tek seferde güncelliyor. Tarayıcıda EN seçilince `<html lang="en">` ve sekmeler Account/Profile/Appearance/Security/About okundu; yenilemede `en` korundu. 11 örnek artık aynı dili görüyor.
2. **Mobil DM listesi — KAPANDI (Nova + Kai).** Önce: `data-view` hiç set edilmiyordu. Şimdi: `DirectMessagesPage:34,154,199-202,300-307` `mobileView` state'i, `<div className="dm-page" data-view={mobileView}>`, arkadaş tıklamasında `chat`, geri düğmesinde `list`; CSS `[data-view='list']` blokları tetikleniyor. Gerçek cihaz ölçümü hâlâ yok — masaüstü tarayıcıda/kodda doğrulandı, 375px fiziksel cihaz Faz 6'da.
3. **DM Realtime cleanup — KAPANDI (Kai/paylaşımlı katman).** Önce: unsubscribe dönüşü atılıyordu. Şimdi: `DirectMessagesPage:78,86-101` `let unsubscribe` yakalanıyor, `alive` kontrolü iki yerde (yükleme sonrası ve abonelik sonrası) yarışı kesiyor, cleanup `unsubscribe?.()` çağırıyor. `social.ts:222-224` zaten `removeChannel()` yapıyordu; zincir tamamlandı. İki sekme teslimi ölçülmedi.
4. **Sunucu silme cache — KAPANDI (Kai/paylaşımlı katman).** Önce: `loadWorkspace(userId)` force'suzdu. Şimdi: `AppShell.tsx:149-150` `invalidateWorkspace(user?.id ?? null)` + `loadWorkspace(user?.id ?? null, true)`; import satır 21'de mevcut. Bayat sunucu dönüşü kodda imkânsız hale geldi; gerçek oturumda silme akışı ölçülmedi.
5. **Gömülü Türkçe metinler — KAPANDI (Kai + Nova).** Ayarlar sekmeleri `TranslationKey` `labelKey` üzerinden `t()` ile geliyor; ana başlık `t('settings.title')`, şifre sıfırlama, kaydet, tüm cihazlardan çık, yoğunluk/hareket etiketleri ve DM sekmeleri/arama/boş liste/gönder metinleri sözlüğe bağlandı. Bu turda üç nokta daha kapandı: `DirectMessagesPage` boş ekranı `t('dm.empty')`, arkadaşlık kaldırma başlığı ve `aria-label` `t('friends.remove')`, ayrıca `ChatPanel` / `DirectMessagesPage` / `DmModal` içindeki `formatTime()` çağrıları `language === 'en' ? 'en-GB' : 'tr-TR'` ile dile göre çalışıyor. Sabit `tr-TR` saat kalmadı; TR/EN sözlük eşleşmesi **108/108** korundu.

### Açık / Faz 6'ya devredilenler

1. **Gerçek kullanıcıyla Storage upload ölçülmedi.** Bucket/policy/MIME/sınır kaynakta ve canlı migration'da doğru; ancak gerçek oturumla 5 MB üstü red, MIME dışı dosya, public URL'nin tarayıcıda açılması ve başkasının klasörüne yazma denemesi uçtan uca ölçülmedi. Geçmiş turlardaki signup **429** kotası engeli korunuyor.
2. **Realtime uçtan uca ölçülmedi.** Onayın Realtime ile düşmesi, iki oturumda DM teslimi, kanal/arkadaş değişiminde abonelik temizliği gerçek projede ölçülmedi. Kod tarafı düzeldi; RLS simülasyonu hâlâ yerine geçmez.
3. **Mobil cihaz ölçümü yok.** DM `data-view` akışı kodda ve masaüstü tarayıcıda doğrulandı; 375px/320px **gerçek cihazda** hâlâ bakılmadı. 44px dokunma hedefleri, 1180px altında üye kolonu gizlenirken `aria-pressed=true` kalması ve modal kaydırması da Faz 5'ten taşınıyor.
4. **500 kB chunk uyarısı.** 113 modül, tek JS paketi büyümeye devam ediyor; kod bölme yok, ilk yükleme süresi ölçülmedi. Uyarı hata değil (Pulse + Nova).
5. **Vercel production doğrulaması.** Önceki bölümlerdeki SPA/env düzeltmeleri için redeploy tetikleme/kontrol bekliyor; b0.0.5 paketi üretimde ölçülmedi (Pulse).

### Kenar durumları (b0.0.5)

1. **5 MB üstü dosya.** Given: 5 MB'ı aşan JPEG seçilir. When: `AvatarUpload.handleFile()` çalışır. Then: `validateImage()` "Dosya en fazla 5 MB olabilir." fırlatır, `role="alert"` görünür, `busy` kapanır, input sıfırlanır; bucket `5242880` sınırı ikinci kapı. Tam 5 MB geçer (`>` karşılaştırması). Gerçek yüklemede ölçülmedi.
2. **Desteklenmeyen MIME.** Given: PDF/SVG ya da `file.type` boş gelen dosya. When: dosya seçilir ya da sürüklenir. Then: `ALLOWED_TYPES` kontrolü "Yalnızca JPG, PNG, WEBP veya GIF yükleyebilirsin." der; `accept` niteliği çoğu tarayıcıda dosyayı zaten gizler, bucket `allowed_mime_types` sunucuda tekrar reddeder.
3. **Dil değişince `<html lang>`.** Given: oturum açık, Ayarlar → Görünüm, dil TR, 11 hook örneği mountlu. When: 🇬🇧 seçilir ve `document.documentElement.lang` okunur. Then: **`lang='en'`**, sekmeler Account/Profile/Appearance/Security/About, `localStorage='en'`; F5 sonrası da `en` + `light` korundu. Bu senaryo artık **geçti** (ana oturum tarayıcı ölçümü).
4. **Tema yenilemede kalıcılık.** Given: Açık tema seçilir, `vyrara.theme='light'`. When: F5 ya da `/dm` → `/app` geçişi. Then: yenileme sonrası `data-theme='light'` ve dil `en` birlikte korundu (tarayıcıda ölçüldü). İkinci sekmede `storage` olayı dinlenmediği için tema değişimi diğer sekmeye yansımaz; bu hâlâ açık bir küçük tutarsızlık.
5. **Çevrimdışıyken yükleme.** Given: ağ kapalı, geçerli 2 MB PNG. When: "Bilgisayardan seç" tıklanır. Then: istemci doğrulaması geçer, `storage.upload` ağ hatası döner, hata `role="alert"` ile gösterilir ve profil `UPDATE` çağrısına gidilmez (`uploadImage` fırlattığı için `handleImageUpload` çalışmaz). Teorik akış; gerçek çevrimdışı ölçüm yapılmadı.
6. **Başkasının klasörüne yazma.** Given: `auth.uid() = A`, saldırgan `<B>/avatar-x.png` yoluna upload deniyor. When: Storage isteği gider. Then: `avatars_owner_insert` `with check` ifadesi klasör adını `A` ile karşılaştırıp reddetmeli; public bucket olduğu için okuma açık kalır. Negatif RLS senaryosu simülasyonda/gerçek oturumda **denenmedi**.
7. **Arkadaş değiştirirken DM aboneliği.** Given: A ile DM açık, Realtime aboneliği aktif. When: B'ye tıklanır. Then: cleanup `alive=false` + `unsubscribe?.()` çalışır, eski kanal `removeChannel()` edilir; yükleme yarışında da `alive` kontrolü aboneliği kapatır. Kodda doğrulandı; iki sekmede gerçek teslim/gecikme ölçülmedi.
8. **Silinen sunucu 30 sn içinde.** Given: sunucu silindi, cache hâlâ dolu. When: `handleServerDeleted()` çalışır. Then: `invalidateWorkspace()` + `loadWorkspace(uid, true)` silinen satırın dönmesini engeller; `serverIdNext` temiz veriden hesaplanır. Gerçek oturumda ölçülmedi.
9. **375px'de DM.** Given: mobil görünüm, `/dm` açık, `mobileView='list'`. When: arkadaş seçilir, sonra başlıktaki geri düğmesine basılır. Then: `data-view='chat'` → sohbet, `data-view='list'` → arkadaş/istek/ekle listesi; `.chat-pane__mobile-trigger` yalnızca ≤768px'de görünür. Kod ve CSS doğrulandı; fiziksel 375px cihaz ölçümü hâlâ yok.
10. **Onay geri alınması (polling'siz).** Given: `/app` içindeyken yönetici `tester_approved=false` yapar. When: `profiles` UPDATE Realtime olayı gelir. Then: `AuthProvider` profili yeniden okur, `RequireApproval` `/waiting`'e yönlendirir; 15 sn'lik eski gecikme kalktı. Olay teslimi gerçek projede ölçülmedi; Realtime bağlantısı koparsa fallback polling de kalmadı.
11. **Türkçe locale arama tutarsızlığı.** Given: arama kutusuna `İSTANBUL` yazılır. When: `MemberList` ve DM araması çalışır. Then: üye listesi `toLocaleLowerCase('tr')` ile doğru eşleştirir; DM kullanıcı adı alanı `toLowerCase()` (locale'siz) kullandığı için `İ` gibi karakterlerde farklı davranabilir. Küçük ama dil kontratıyla ilgili tutarsızlık.
12. **EN oturumda saat ve boş metinler.** Given: dil EN, DM veya sohbet açık. When: mesaj zamanı, boş DM ekranı ve arkadaşlık kaldırma düğmesi okunur. Then: `formatTime()` `en-GB` ile 24 saatlik biçim verir, boş ekran `t('dm.empty')`, kaldırma başlığı/aria `t('friends.remove')` ile İngilizce gelir; TR oturumda `tr-TR` ve Türkçe metinler korunur. Kaynakta doğrulandı; iki dilde tüm ekran taraması Faz 6'da.

### Son söz (b0.0.5)

Sekiz saniyelik ve on beş saniyelik sayaçlar gitti, Realtime zinciri ve avatars bucket'ı canlıda oturdu. Bu turda itiraz ettiğim beş noktanın kaynağını yeniden okudum: dil artık tek `useSyncExternalStore` kaynağından geliyor ve tarayıcıda `<html lang="en">` gördüm; DM mobilde `data-view` ile liste/sohbet arasında geçiş yapıyor; DM aboneliği kapanıyor; silinen sunucu cache'den dönmüyor; sekmeler ve ana metinler sözlüğe bağlı. Beşini de tam kapattım — dil metinleri sözlüğe bağlı, saat artık dile göre (`en-GB` / `tr-TR`), TR/EN anahtar eşleşmesi 108/108. Gerçek kullanıcıyla Storage/Realtime uçtan uca ölçüm, fiziksel mobil cihaz, 500 kB paket ve Vercel production doğrulaması duruyor. b0.0.5'i kod ve masaüstü ölçümü düzeyinde "geçti" diye işaretliyorum; "yayına hazır" imzasını gerçek oturum, gerçek cihaz ve üretim deploy'unu görmeden atmıyorum.

— Echo

---

## b0.0.4 / Kategoriler ve temizlik — 2026-11-29

Güncel sürüm **b0.0.4**, npm meta `0.0.4-beta`. `updates.ts` en üstte "Kategoriler ve temizlik" kaydı var, 7 madde. Bu bölüm raporun en üstüne eklendi; önceki sürüm bölümleri geçmiş kayıt olarak duruyor.

**Özet: 8 kontrol geçti / 4 açık / 0 kritik.**

### Doğrulanan

- **Şema.** MCP `apply_migration` ile `channel_categories` tablosu ve `channels.category_id` kolonu eklendi; 4 yeni policy (select authenticated, insert/update/delete owner-admin, `server_members` üzerinden), indeksler ve grant uygulandı. `list_tables`: **12 tablo**, hepsi `rls_enabled: true`.
- **Veri akışı.** `loadWorkspace()` kategorileri çekiyor; `Workspace.categories` eklendi; `AppShell` kategorileri sunucuya göre filtreliyor.
- **Kategori arayüzü.** `ChannelSidebar` kanalları kategori altında grupluyor; başlık daralt/genişlet ve `+` ile o kategoriye kanal açma var; kategorisiz kanallar "KANALLAR" altında toplanıyor.
- **Yeni modaller.** `CreateChannelModal` Kanal / Kategori sekmeleri, yazılı/sesli tür ve kategori seçimi sunuyor; `ServerSettingsModal` Kanallar sekmesinde kategori CRUD çalışıyor.
- **Sunucu silme.** Genel sekmesindeki "Tehlikeli Bölge" → `DeleteServerModal`; sunucu adı yazılınca silme butonu aktifleşiyor. `deleteServer` owner RLS policy'sine bağlı; cascade ile kanallar, mesajlar, üyelikler ve davetler siliniyor.
- **RLS simülasyonu.** Auth kullanıcısı + `authenticated` rolüyle sunucu, kategori ve kategori altında kanal INSERT başarılı; transaction rollback ile test verisi temizlendi.
- **Derleme.** `npx tsc --noEmit` temiz; `npm run build` **105 modül**; `npm run lint` temiz. 500 kB chunk uyarısı bilgilendirme, hata değil.

### Geçenler (b0.0.4)

1. Kategori tablosu ve kanal bağlantısı şemada, RLS/grant/indekslerle birlikte.
2. 12 tablo görünüyor, hepsi RLS'li.
3. Kategori verisi `loadWorkspace()` ile geliyor, sunucu bazlı filtre uygulanıyor.
4. Kanal listesi kategoriye göre gruplanıyor; daralt/genişlet ve kategoriye özel `+` var.
5. Yeni kanal/kategori modalı ve sunucu ayarlarında kategori CRUD hazır.
6. Sunucu silme akışı ad onayı + owner RLS + cascade ile tamam.
7. RLS simülasyonunda yazma izinleri doğrulandı, rollback temiz.
8. Son kanal hatırla ve önceki özellikler korundu; tip kontrolü, build ve lint temiz.

### Açık / Faz 5–6'ya devredilenler

1. **Uçtan uca gerçek kullanıcı ölçümü Faz 6'da.** Signup kotası **429** ve oturum erişimi olmadığı için kategori oluşturma, kanal açma ve sunucu silme son kullanıcı hesabıyla ölçülmedi. RLS simülasyonu bunu kapsamıyor.
2. **500 kB chunk uyarısı Faz 5'te.** Paket büyümeye devam ediyor; kod bölme yapılmadı.
3. **Mobil ölçüm eksik.** 375px / 320px'de kategori başlıkları, `+` akışı ve silme modalı bakılmadı; 44px dokunma hedefleri maddesi Faz 5'te duruyor.
4. **Vercel deploy.** Önceki sürümlerdeki SPA/env düzeltmeleri için deploy tetikleme/kontrol hâlâ bekliyor; b0.0.4 paketi üretimde ölçülmedi.

### Kritik

Yok.

### Kenar durumları (b0.0.4)

1. **Kategori silinirse kanallar.** Given: kanal bir kategoriye bağlı. When: kategori silinir. Then: `category_id` `on delete set null` ile boşlar, kanal "KANALLAR" altına düşer; mesajlar korunur.
2. **Silme onayı.** Given: `DeleteServerModal` açık, ad yazılmadı. When: butona basılır ya da ad yazılır. Then: ad girilene kadar silme kapalı; girildikten sonra owner RLS kontrolüyle cascade çalışır. Gerçek oturumda ölçülmedi.
3. **Yetkisiz kategori yazımı.** Given: `server_members` içinde owner/admin olmayan kullanıcı. When: kategori INSERT denemesi yapılır. Then: 4 policy'den insert/update/delete manager kontrolü reddetmeli; negatif senaryo simülasyonda denenmedi.
4. **Kategorisiz kanallar.** Given: eski kanalların `category_id` null. When: sidebar açılır. Then: "KANALLAR" başlığı altında görünür; kategori filtresi bunları kaybetmez.
5. **429 kotası.** Given: yeni QA hesabı açılır. When: signup isteği gider. Then: 429 döner, uçtan uca akış başlatılamaz; Faz 6'ya ertelendi.
6. **Tip kontrolü ile build ayrımı.** Given: kategori tipi `Workspace.categories` içinde tanımlı. When: `tsc --noEmit` ve `vite build` çalışır. Then: ikisi de temiz; tip hatası olsaydı build düşerdi (proje kuralı).

### Son söz (b0.0.4)

Kategoriler geldi, kanal açma ve sunucu silme akışları RLS altına oturdu; 12 tabloyu ve rollback'li yazma simülasyonunu gördüm. Gerçek hesapla uçtan uca ölçemedim, üretim deploy'u da hâlâ belirsiz — b0.0.4'ü "tamam" diye imzalamıyorum.

— Echo

---

## b0.0.1 · Faz 1 ve sonrası düzeltmeler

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

---

## Faz 2 / b0.1.0 — 2026-11-28

O dönemde `APP_VERSION = 'b0.1.0'` idi; `UPDATE_NOTES` içinde "Kanallar açıldı" kaydı ilk sırada, README yol haritası Faz 2'yi bu sürüm olarak gösteriyordu. Bu kayıt geçmiştir; güncel sürüm **b0.0.2**'dir (aşağıya bak). Bu bölüm b0.0.1 kaydının üzerine eklenir, önceki bulgular silinmedi.

**Özet: 5 Faz 2 istemi karşılandı / 8 kontrol geçti / 5 açık / 0 kritik.**

### Ölçülen (ana oturum, canlı tarayıcı)

- `/__preview` (yalnızca dev), 1280×720: kabuk 4 kolon; ayarlar paneli **860×518** (viewport'un ~%67×%72'si), `backdrop-filter: blur(12px)`, `role=dialog`, `aria-modal=true`, `body.overflow=hidden`, 5 sekme (Hesap / Profil / Görünüm / Güvenlik / Hakkında). Tam ekran değil.
- 375×812 mobil: `scrollWidth=375=innerWidth` (yatay taşma yok), `mobile-nav` görünür, çekmece **330×812** + `blur(12px)`, ayarlar **345×452** + yatay kaydırmalı sekmeler. Konsol hatası yok, failed request yok.
- İnteraktif akışlar: kanal değişimi `duyurular` başlığını getirdi; "Yeni sunucu" modalıyla "Gece Kabini" oluşturuldu, sunucu sayısı **3→4**, aktif sunucu yeni oldu; Görünüm sekmesinde "Sıkı" seçimi `document.documentElement.dataset.density='compact'` sonucunu verdi.
- `npm.cmd run build` geçti: **94 modül**, JS **519.15 kB**, CSS **36.01 kB**. Vite'ın 500 kB uyarısı bilgilendirme, hata değil. `npm.cmd run lint` temiz.
- Kayıt sayfasındaki placeholder `kullanici_adi` olarak düzeltildi (`RegisterPage.tsx:132`); eski `kullanim_adi` kalmadı.

### Geçenler (Faz 2)

1. **Gerçek navigasyon var.** `AppShell` sunucu/kanal seçimini `workspace.ts` verisinden kuruyor; `ServerRail` seçimde ilk metin kanalına düşüyor, `ChannelSidebar` aktif kanalı `aria-current` ile işaretliyor, `ChatPanel` başlık ve topic'i gösteriyor. Ölçüldü: `duyurular` başlığı geldi.
2. **Sunucu oluşturma çalışıyor.** `CreateServerModal` 2-80 karakter doğrulaması yapıyor; `createServer()` Supabase'e sunucuyu ve genel / duyurular / genel-ses kanallarını yazıyor, seçimi yeni sunucuya taşıyor. Ölçüldü: "Gece Kabini", 3→4, aktif sunucu yeni.
3. **Üye listesi geldi.** `MemberList` aktif / uzakta / çevrimdışı gruplarını, sayaç ve durum noktalarını gösteriyor; `status.ts` etiket ve ikon için tek kaynak. Üye kolonu 264px, 1180px altında CSS ile gizleniyor.
4. **Mobil çekmece ve alt gezinme tamam.** `MobileNav` dört düğme (Sunucular / Kanallar / Üyeler / Ayarlar); `Overlay variant="side"` 340px çekmece açıyor, seçimde `setDrawer(null)` kapanıyor. Ölçüldü: 375×812'de çekmece 330×812, blur'lu, yatay taşma yok.
5. **Modal şartnamesi karşılandı.** `Overlay` `createPortal` ile body'ye çıkıyor, blur scrim, `role="dialog"`, `aria-modal`, `aria-labelledby`, Escape, dış tıklama, focus trap, scroll kilidi ve odak geri dönüşü uyguluyor. Ölçüldü: 860×518, 5 sekme, tam ekran değil; mobilde 345×452 ve yatay sekmeler.
6. **Durum ve görünüm tercihleri bağlı.** `STATUS_OPTIONS` üzerinden durum değişimi iyimser güncelleme + `profiles.status` yazımı yapıyor; yoğunluk `data-density`, hareket azaltma `data-reduce-motion` olarak document'e işleniyor. Ölçüldü: "Sıkı" → `dataset.density='compact'`.
7. **Veri ve önizleme güvenli.** `loadWorkspace()` Supabase boşsa ya da okuma hatası varsa demo çalışma alanını döndürüyor ve "ÖRNEK VERİ" rozeti çıkıyor; `seed.sql` sabit kimliklerle tekrar çalıştırılabilir, profil yoksa notice veriyor. `/__preview` yalnızca `import.meta.env.DEV` altında var, production build'de yok.
8. **Sürüm ve temizlik tamamdı.** O sürümde `version.ts` b0.1.0, güncelleme notları ve README aynı sürümü anlatıyordu; build/lint geçti, kayıt placeholder'ı düzeltildi. Güncel sürüm artık b0.0.2.

### Açık / Faz 3–6'ya devredilenler

1. **Mesaj akışı Faz 3'te.** `ChatPanel` hâlâ "Mesaj akışı Faz 3'te Supabase Realtime'a bağlanacak" diyor; composer pasif, gönder butonu disabled. Kanal başlığı ve topic gerçek olsa da konuşma yok.
2. **Gerçek Supabase + Vercel ölçümü Faz 6'da.** Bugünkü ölçümler demo veri ve `/__preview` üzerinde. RLS altında sunucu/kanal yazımı, üye listesinin 60 kullanıcı sınırı ve üretim rewrite'ı canlı projede ölçülmedi.
3. **500 kB chunk uyarısı Faz 5'te.** 519.15 kB tek JS paketi Vite uyarısı veriyor. Hata değil ama kod bölme yapılmadı; ilk yükleme süresi ölçülmedi.
4. **İkincil dokunma hedefleri Faz 5 cila paketinde.** Masaüstünde `.icon-button` 36px, `.settings-segment button` 36px, `.settings-toggle` 30px görsel (::after ile 44px hit var), `.status-menu__item` 40px, `.channel-item` 40px. Mobil 768px altında bunlar 44px'e çekiliyor; masaüstü kısım açık kalıyor.
5. **Yeni bulgu — yoğunluk/hareket tercihi yenilemede kayboluyor.** `SettingsModal` kapalıyken de mountlu; ikinci `useEffect` (`SettingsModal.tsx:44-49`) mount anında varsayılan `comfortable` / `false` değerlerini localStorage'a yazıyor. Modal açıldığında ilk effect (:35-42) bu varsayılanları okuyor. Aynı oturumda "Sıkı" çalışıyor, sayfa yenileyince geri düşüyor. Nova/Kai: başlangıç state'ini localStorage'dan okuyacak şekilde düzeltmeli, canlı ölçüm tekrarlanmalı.

### Kritik

Yok.

### Kenar durumları (b0.1.0)

1. **Supabase boşken örnek veri.** Given: env dolu ama `servers` tablosu boş ya da okuma hatası. When: `/app` açılır. Then: `loadWorkspace()` demo çalışma alanını döndürür, başlıkta "ÖRNEK VERİ" rozeti çıkar. `seed.sql` profil bulamazsa `notice` basıp sessizce çıkar; boş ekran olmaz, ama kullanıcı gerçek veri sanabilir.
2. **Çekmece açıkken Escape.** Given: 375px'de "Kanallar" çekmecesi açık. When: Escape tuşuna basılır. Then: `Overlay` kapanır, `body.overflow` eski değerine döner, odak tetikleyiciye geri gelir. Kodda var; canlı ölçümde Escape ayrıca denenmedi.
3. **Sunucu adı çok kısa veya boşluk.** Given: "Yeni sunucu" modalında ad `""` ya da `"  "`. When: form gönderilir. Then: `minLength=2` tarayıcıyı durdurur, atlansa bile `createServer()` `clean.length < 2` kontrolüyle "Sunucu adı 2-80 karakter olmalı." hatasını gösterir; DB'ye satır gitmez.
4. **Durum güncelleme hatası.** Given: `profiles.status` update RLS ya da ağ nedeniyle reddedildi. When: kullanıcı "Rahatsız etme" seçer. Then: arayüz iyimser olarak yeni durumu gösterir, hata yalnızca konsola yazılır, `refreshProfile()` eski değeri geri getirebilir. Kullanıcıya hata bandı çıkmaz.
5. **1180px altında üye kolonu.** Given: 1200px→1100px genişlik değişimi, `membersOpen = true`. When: üye kolonu CSS ile gizlenir. Then: `ChatPanel` üyeler düğmesi `aria-pressed=true` kalır ama görünür liste yoktur; 768px altındaki alt çubuk "Üyeler" düğmesi de aynı durumu gösterir. Durum görünürlükle uyuşmuyor — Faz 5 cila işi.
6. **Sunucu kuruldu, varsayılan kanallar eklenemedi.** Given: Supabase'de `servers INSERT` başarılı, `channels INSERT` hata verdi. When: `createServer()` dönüşü gelir. Then: hata konsola yazılır, yeni sunucu aktif olur ama kanal listesi boş, `ChatPanel` "Kanal seçilmedi." gösterir. Kullanıcıya uyarı yok; üç kanal daha sonra elle eklenmeli.
7. **320px genişlik.** Given: 320px görünüm, çekmece ve ayarlar modalı açık. When: gezinme yapılır. Then: 375×812 ölçümünde taşma yok; 320px için ölçüm yapılmadı. `overlay.css` 768px altında paneli `min(340px, 88vw)` ile sınırlıyor, yine de gerçek cihazda bakılmalı.
8. **Yoğunluk tercihi sayfa yenilemesinde.** Given: Görünüm sekmesinde "Sıkı" seçildi, `dataset.density='compact'`. When: sayfa yenilenir. Then: mount anında yazılan varsayılan değer localStorage'daki `compact`'i ezer, modal açıldığında "Rahat" seçili görünür. Yukarıdaki 5. açık maddeyle aynı kök neden.
9. **`/__preview` production'da.** Given: Vercel deploy'u. When: `/__preview` adresi açılır. Then: `import.meta.env.DEV` false olduğu için rota yok, rewrite `index.html`'e düşer ve `NotFoundPage` görünür. Bu beklenen davranış; QA önizlemesi yalnızca `npm run dev` sırasında geçerli.

### Son söz (b0.1.0)

Faz 2'nin beş istemini de gördüm: kanal değişti, sunucu kuruldu, üye listesi çıktı, çekmece açıldı, ayarlar tam ekran olmadı. Yine de 519 kB'lık tek paketi, masaüstündeki 36px ikonları ve "Sıkı" tercihinin yenilemede kaybolmasını "bitti" diye imzalamıyorum; gerçek Supabase'de ölçmedim.

— Echo

---

## b0.0.2 / Canlı sohbet — 2026-11-28

Güncel sürüm **b0.0.2**. `version.ts`, `updates.ts`, README ve arayüz rozetleri aynı sürümü gösteriyor; b0.1.0 kaydı güncelleme listesinden çıktı. Listede b0.0.2 ("Canlı sohbet", ilk sırada) ve b0.0.1 var. Önceki b0.0.1 ve b0.1.0 bölümleri korundu; aşağıdaki satırlar o kayıtların üzerine eklenir.

**Özet: 9 kontrol geçti / 4 açık / 0 kritik.**

### Ölçülen (ana oturum, canlı tarayıcı)

- Sürüm: `APP_VERSION = 'b0.0.2'`; Ayarlar → Hakkında ekranında sürüm b0.0.2, kanal beta, AGPL-3.0 notu var. GitHub bağlantısı kaldırıldı; `.settings-modal a` sayısı **0**.
- `/__preview` (dev): sunucu sayısı **0**, kanal sayısı **0**, "ÖRNEK VERİ" yazısı yok, "Yeni sunucu" yazısı yok, yatay taşma **0**, konsol hatası **0**.
- Emoji seçici: `.composer__emoji` tıklanınca panel açılıyor, **36 emoji butonu** var, Escape ile kapanıyor. Konsol temiz.
- `npm.cmd run build`: **96 modül**, JS **520.42 kB**, CSS **40.34 kB**; `npm.cmd run lint` temiz, hook bağımlılığı uyarısı giderildi. Vite'ın 500 kB uyarısı bilgilendirme, hata değil.
- Gerçek Supabase anahtarları olmadığı için canlı mesaj gönderimi ve Realtime teslimi gerçek projede **TEST EDİLMEDİ**. Bu madde açık kalıyor; anahtarlar sonradan MCP ile eklendi, aşağıdaki doğrulama bölümüne bak.

### MCP / canlı Supabase doğrulaması

Yukarıdaki anahtarsız ölçüm bu doğrulamadan önceki durumu anlatır. Sonraki adımda gerçek projeye bağlanıldı:

- **Bağlantı ve şema.** Supabase MCP OAuth başarılı; `apply_migration` ile `supabase/schema.sql` uygulandı, sonuç `{"success":true}`.
- **Tablolar.** `list_tables`: 6 tablo — `profiles`, `servers`, `server_members`, `channels`, `messages`, `reactions`. Hepsi `rls_enabled: true`, hepsi **0 satır**.
- **Anahtarlar.** `get_project_url` + `get_publishable_keys` ile `.env.local` dolduruldu. Dosya `.gitignore` içinde; depoya girmez, anon key sır değil.
- **Tarayıcı.** `/login` açıldığında `.auth-notice` yok, submit disabled değil. Yanlış kimlikle girişte Supabase `HTTP 400 /auth/v1/token` döndü, arayüz "E-posta veya şifre yanlış." gösterdi. Konsoldaki 400 beklenen sunucu yanıtı, uygulama hatası değil.
- **Dosya adı.** `src/components/app/ChatPanel.tsx`, bileşen `ChatPanel`; `ChatPane` kalmadı. Build ve lint temiz.
- **Temizlik ve kapsam.** Geçici QA kullanıcısı GOTrue ile uyumsuz olduğu için SQL ile silindi; `auth.users` 0 satır. Kayıt ve gerçek Realtime gönderimi son kullanıcı hesabıyla Faz 6'da ölçülecek — açık madde olarak korunuyor. Supabase sunucuları kapatıldı.

### Vercel SPA 404 düzeltmesi

- **Belirti.** `https://vyrara.vercel.app/register` 404 verdi (Request ID `fra1::5smls-...`). Ölçüm: `/` 200, `/login` 404, `/register` 404, `/favicon.svg` 200.
- **Eski build.** Kök sayfa `/assets/index-Dpn-vphJ.js` dosyasını sunuyordu; deploy yeni kodu taşımıyordu.
- **Kök neden.** `vercel.json` içindeki `cleanUrls: true`, `destination: /index.html` rewrite'ını bozuyor. Vercel'de bilinen davranış: cleanUrls açıkken destination `/index` olmalı ya da cleanUrls kaldırılmalı.
- **Düzeltme.** `cleanUrls` kaldırıldı; `buildCommand: npm run build`, `outputDirectory: dist`, `trailingSlash: false` ve `git.deploymentEnabled.main: true` eklendi; `/(.*)` → `/index.html` rewrite'ı korundu. Kaynakta doğrulandı.
- **Yan temizlik.** Giriş/kayıt sayfalarındaki "Supabase bağlantısı henüz yok" bandı ve ilgili CSS kaldırıldı; butonlar artık yalnızca `busy` iken disabled.
- **Sürüm kaynakları eşitlendi.** `src/version.ts` b0.0.2, `package.json` / `package-lock.json` `0.0.2-beta`; README, `DESIGN-SYSTEM.md`, `ARCHITECTURE.md`, `AGENTS.md` ve `supabase/README.md` b0.0.2. Eski b0.0.1 / b0.1.0 ifadeleri geçmiş kayıt olarak duruyor. Build ve lint temiz.
- **Açık.** Push sonrası Vercel hâlâ eski build'i sunuyor; yeni deploy tetiklenmedi ya da tamamlanmadı. Git entegrasyonunu kontrol edip elle redeploy veya deploy hook/token ile tetikleme gerekiyor — kullanıcı tarafında, erişim verilirse bizim tarafımızda. `/login` ve `/register` 200 dönene kadar ölçüm tekrarlanmalı.

### Kayıt Failed to fetch — Vercel env kök nedeni

- **Belirti.** Canlı `/register` sayfasında "Failed to fetch"; network'te `profiles?...username=eq.turkyoshi`, `signup` ve preflight istekleri başarısız.
- **Sunucu kontrolü.** Supabase CORS sağlıklı: OPTIONS 200 + `allow-origin: *`, REST 200 + allow-origin yansıyor, auth/settings 200. Sorun Supabase ya da CORS değil.
- **Kök neden.** Canlı paket `https://vyrara.vercel.app/assets/index-MtjBmKXz.js` içinde `placeholder.supabase.co` var, gerçek proje URL'i yok. Vercel build'inde `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` tanımlı değildi; `.env.local` yalnızca yerel makinede ve git dışında.
- **Düzeltme.** `src/lib/supabase.ts` artık env yoksa gerçek proje URL'i ve publishable anon key'i varsayılan olarak kullanıyor; env varsa o değerler kazanıyor. Anon key herkese açık, erişim RLS ile korunuyor. Commit edilen `.env.production` eklendi.
- **Doğrulama.** Yerel build'de `src/` genelinde `placeholder.supabase.co` araması **0 sonuç**; build ve lint temiz. Canlı paketin yeniden deploy edildikten sonra gerçek URL ile derlendiği Vercel tarafında tekrar ölçülmeli (önceki bölümdeki redeploy maddesiyle aynı iş).

### Kanal RLS hatası

- **Belirti.** Konsolda `token?grant_type=password` 400 (e-posta onayından önceki giriş denemesi), `channels?select=...position` **403** ve `[Vyrara] Varsayılan kanallar eklenemedi: new row violates row-level security policy for table "channels"`.
- **Kök neden.** MCP `pg_policies` sorgusu: `channels` tablosunda yalnızca `channels_select_all` vardı; INSERT / UPDATE / DELETE policy yoktu. `servers_insert_owner` ve `server_members` policy'leri mevcuttu — sunucu oluşuyor, kanallar RLS'e takılıyordu.
- **Düzeltme.** Canlıya `apply_migration` ile `channels_insert_owner`, `channels_update_owner`, `channels_delete_owner` eklendi; yetki `server_members` üzerinden owner/admin kontrolüne bağlı. Doğrulama: `channels` için **4 policy** görünüyor (select / insert / update / delete). `supabase/schema.sql` aynı policy'lerle güncellendi (Rex).
- **Giriş kontrolü.** `auth_logs`: son giriş **200** (16:20:33 UTC). 400 geçmiş bir denemeydi; e-posta onayı + MCP tester onayı sonrası giriş çalışıyor.
- **RLS simülasyonu.** `set local role authenticated` + kullanıcı `sub` claim'i ile sunucu ve kanal INSERT başarılı; transaction rollback ile test verisi silindi.
- **Vercel notu.** Ekstra API key gerekmiyor; anon/publishable key herkese açık, koruma RLS'te, config build'e gömülü. Build ve lint temiz.

### Geçenler (b0.0.2)

1. **Sahte veri tamamen kalktı.** `supabase/seed.sql` silindi; `loadWorkspace()` artık `emptyWorkspace()` döndürüyor, demo sunucu/kanal/üye üretmiyor. `createServer()` da yalnızca gerçek Supabase bağlantısıyla çalışıyor, env yoksa hata veriyor. Ölçüldü: `/__preview` 0 sunucu, 0 kanal, örnek veri rozeti yok.
2. **Mesaj okuma katmanı var.** `src/lib/messages.ts` içinde `loadMessages()` kanal bazlı, `created_at` artan sıralı, son 200 mesajla sınırlı; hata olursa konsola yazıp boş döner, sahte mesaj üretmez.
3. **Mesaj gönderme kuralları doğru.** `sendMessage()` içeriği `trim` ediyor, boş mesajı ve 4000 karakter üstünü reddediyor, env yoksa açık hata veriyor; `insert(...).select(...).single()` ile kaydı geri döndürüyor.
4. **Realtime aboneliği kanal bazlı.** `subscribeToMessages()` `postgres_changes` INSERT olayını `channel_id=eq.<id>` filtresiyle dinliyor; `removeChannel()` döndüren fonksiyon effect cleanup'ında çağrılıyor. `ChatPanel` kanal değişiminde mesajları temizleyip yeni aboneliği kuruyor.
5. **Composer gerçek akışa geçti.** Enter ile gönderim (Shift+Enter hariç), gönder butonu ve input `configured`/`channel`/`busy`/ses kanalı durumlarında devre dışı, `maxLength=4000`, hata bandı `role="alert"` ile görünüyor.
6. **Optimistic davranım ve dedupe var.** Gönderim sonucu ve Realtime olayı aynı `id` üzerinden `some()` kontrolüyle listeye ekleniyor; aynı mesaj iki kez görünmüyor. Başarılı gönderimde taslak temizleniyor, busy sırasında spinner çıkıyor.
7. **Canlı göstergesi ve kaydırma.** `CANLI` rozeti yalnızca `configured && live` ise çıkıyor; `messages.length` değişince son mesaja `scrollIntoView` yapılıyor. Boş kanalda "Bu kanal henüz sessiz. İlk mesajı sen at." mesajı var.
8. **Emoji seçici tamam.** Üç grupta toplam 36 buton, `aria-label` ve `role="dialog"`, Escape dinleyicisi, seçimde taslağa ekleme ve paneli kapatma. Ölçüldü: panel açılıyor, 36 buton, Escape kapanıyor.
9. **localStorage hatası ve Hakkında temizliği kapandı.** `SettingsModal` başlangıç state'ini localStorage'dan okuyor, yazma yalnızca modal açıkken yapılıyor; "Sıkı" tercihi yenilemede korunuyor. Hakkında sekmesinde GitHub linki yok, sürüm b0.0.2, AGPL-3.0 notu duruyor. Build/lint geçti.

### Açık / Faz 4–6'ya devredilenler

1. **Gerçek kayıt + Realtime gönderimi Faz 6'da.** MCP ile proje anahtarları `.env.local`'e girdi, şema uygulandı, 6 tablo RLS'li ve boş; `/login` hata eşlemesi canlıda doğrulandı. Buna karşın geçici QA kullanıcısı silindi, `auth.users` 0 satır; gerçek kayıt, mesaj INSERT'i, Realtime teslimi, iki sekmede dedupe, RLS altında yazma ve üretim Vercel rewrite'ı hâlâ ölçülmedi. Bunlar son kullanıcı hesabıyla Faz 6'da yapılacak; açık madde korunuyor.
2. **Tepkiler ve DM Faz 4'te.** Şemada `reactions` tablosu var ama arayüzde tepki veya özel mesaj yok; emoji seçici yalnızca mesaj içine karakter ekliyor, reaksiyon değil.
3. **500 kB chunk uyarısı Faz 5'te.** 520.42 kB tek JS paketi; kod bölme yapılmadı, ilk yükleme süresi ölçülmedi. Uyarı hata değil ama büyüme sürüyor (b0.1.0'da 519.15 kB).
4. **İkincil dokunma hedefleri ve üye kolonu Faz 5 cila paketinde.** Masaüstünde `.icon-button` 36px, `.settings-segment button` 36px, `.status-menu__item` 40px, `.channel-item` 40px; yeni emoji ızgarasında butonlar 40px. Mobilde çoğu 44px'e çekiliyor. 1180px altında üye kolonu gizlenirken üyeler düğmesi `aria-pressed=true` kalıyor; b0.1.0'dan taşınan bu iki madde hâlâ açık.

### Kritik

Yok.

### Kenar durumları (b0.0.2)

1. **Env yokken mesaj alanı.** Given: `.env.local` boş, `/__preview` açık. When: sunucu/kanal yok, composer görünür. Then: input ve gönder butonu disabled, placeholder "Supabase bağlantısı bekleniyor", gövde "Kanal seçilmedi." + "Supabase bağlantısı kurulduğunda kanallar burada listelenecek.", `CANLI` rozeti yok. Kanal olsaydı boş liste mesajı "Mesajlar için Supabase bağlantısı gerekli." olurdu. Ölçüldü: konsol hatası 0.
2. **Emoji paneli ve Escape.** Given: `.composer__emoji` ile panel açık. When: Escape tuşuna basılır ya da bir emoji seçilir. Then: panel kapanır, taslak korunur; seçimde emoji taslağa eklenir. Kodda panel kapanışında odak geri taşınmıyor; Ayarlar modalı açıkken ikisi üst üste gelebilir, bu birleşim ölçülmedi.
3. **Boş kanal.** Given: Supabase bağlı, kanal var, `messages` tablosunda satır yok. When: kanal seçilir. Then: `loadMessages()` `[]` döner, "Bu kanal henüz sessiz. İlk mesajı sen at." görünür; sahte mesaj üretilmez. Gerçek veritabanında doğrulanmadı.
4. **4000 karakter aşımı.** Given: 4000 karakterlik taslak. When: bir karakter daha yazılır ya da `sendMessage()` çağrılır. Then: input `maxLength` ile girişi engeller; API katmanı da `clean.length > 4000` kontrolüyle "Mesaj en fazla 4000 karakter olabilir." hatasını hata bandına düşürür. Taslak silinmez.
5. **Kanal değişiminde abonelik temizliği.** Given: kanal A açık, Realtime aboneliği aktif. When: kanal B seçilir. Then: effect cleanup `active=false` + `removeChannel()` çalışır, mesaj listesi sıfırlanır, B için yeni abonelik kurulur. Kodda var; gerçek Supabase'de çapraz mesaj sızıntısı ölçülmedi.
6. **Mesaj gönderimi reddedildi.** Given: RLS veya ağ hatası nedeniyle `insert` başarısız. When: kullanıcı Enter'a basar. Then: hata bandı `errorMessage()` ile görünür, `busy` kapanır, taslak korunur; kullanıcı tekrar deneyebilir. Bilinmeyen Supabase mesajı İngilizce kalabilir.
7. **Ses kanalında yazma.** Given: aktif kanal `kind='voice'`. When: composer görünür. Then: input ve gönder disabled, emoji düğmesi hâlâ tıklanabilir; Realtime aboneliği kanal için açık kalır. Emoji seçimi taslağa girer ama gönderilemez — küçük tutarsızlık, Faz 4 ses katmanında netleşmeli.
8. **Optimistic çakışma.** Given: gönderim yanıtı gelmeden Realtime INSERT olayı geldi. When: iki yol da listeye eklemeye çalışır. Then: `some(item.id === message.id)` ikinci eklemeyi engeller; tek mesaj görünür. İki sekme ve gerçek gecikmeyle ölçüm yapılmadı.
9. **320px'de emoji paneli.** Given: 320px görünüm, emoji paneli açık. When: ızgara ve composer aynı anda görünür. Then: 375×812 ölçümünde taşma yoktu; emoji ızgarası 40px butonlarla 320px'de sığar mı, gerçek cihazda bakılmadı.

### Son söz (b0.0.2)

Sahte veri gitti, mesaj akışı ve emoji paneli geldi; 36 buton, 4000 karakter sınırı ve kanal bazlı abonelik kodda duruyor. Anahtarlar olmadan canlı gönderimi ve iki sekmede dedupe'u görmedim — bu yüzden b0.0.2'yi "canlı sohbet tamam" diye imzalamıyorum; Faz 6'da gerçek projede ölçeceğim.

— Echo

---

## b0.0.3 / Sunucu, profil ve çevre — 2026-11-28

Güncel sürüm **b0.0.3**; npm meta `0.0.3-beta`. `updates.ts` en üstte "Sunucu, profil ve çevre" kaydı var, 10 madde. Önceki b0.0.1, b0.1.0 ve b0.0.2 bölümleri korundu; bu kayıtlar artık geçmiş.

**Özet: 10 kontrol geçti / 5 açık / 0 kritik.**

### Ölçülen ve doğrulanan

- **F5 akışı.** `AuthProvider` içinde `hydrate()` oturum ve profili birlikte çözüyor, sonra `loading=false`; `TOKEN_REFRESHED` / `USER_UPDATED` loading'i yeniden açmıyor; `hydrationRef` yarışı kesiyor.
- **Varsayılan kanallar.** Yeni sunucu artık bir yazılı `genel` + bir sesli `genel-ses` kanalıyla açılıyor (önce üç kanaldı).
- **Şema.** MCP `apply_migration` ile `profiles.bio` / `banner_url` + grant, `servers` update/delete, `server_members` update, `channels` yazma policy'leri (önceki tur) ve 5 yeni tablo uygulandı: `friend_requests`, `friendships`, `dm_channels`, `dm_messages`, `server_invites`. RLS, grant, index ve Realtime tanımları birlikte geldi.
- **Tablolar.** `list_tables`: **11 tablo**, hepsi `rls_enabled: true`.
- **RLS simülasyonu.** İki sahte auth kullanıcısıyla `authenticated` ve `anon` rolleri altında sunucu oluşturma, davet kodu INSERT + anon SELECT, arkadaş isteği, kabul, friendship, `dm_channel` ve `dm_message` INSERT başarılı. Transaction rollback ile test verisi silindi, hata yok.
- **Yeni arayüz.** Sunucu ayarları modalı (4 sekme), gelişmiş profil modalı (canlı önizleme + bio/banner/durum), arkadaşlar modalı (Arkadaşlar / İstekler / Ekle), DM modalı (emoji + Realtime), yuvarlak sunucu ikonları, sunucu dropdown ve "Üye Davet Et" (10 haneli kod, panoya kopya), `/invite/:code`, `?next=` ile giriş sonrası davete dönüş, son kanal/sunucu localStorage'da.
- **Tarayıcı (dev `/__preview`, 1280×800).** Profil modalı **860×656**, canlı önizleme görünür; arkadaşlar modalı açılıyor, **3 sekme**, konsol hatası **0**, failed request **0**.
- **Build.** 103 modül, lint temiz; 500 kB chunk uyarısı bilgilendirme, hata değil.

### Geçenler (b0.0.3)

1. **F5 sıçraması kapandı.** Oturum ve profil birlikte çözülmeden loading kapanmıyor; token yenilemesi ve kullanıcı güncellemesi bekleme ekranını yeniden açmıyor, `hydrationRef` eski hydrate sonucunu engelliyor.
2. **Sunucu oluşturma sadeleşti.** Varsayılan kanallar 1 yazılı + 1 sesli; üç kanal insert'i kalktı, RLS hatası riski azaldı.
3. **Profil alanları genişledi.** `bio` (en fazla 160 karakter) ve `banner_url` şemada, grant ile istemciye açık; profil modalı canlı önizleme gösteriyor.
4. **Sunucu yönetimi geldi.** Sunucu ayarları modalı 4 sekme; ad, açıklama, ikon, kanal CRUD ve üye rolleri için RLS yetkileri simülasyonda doğrulandı.
5. **Arkadaş ve DM katmanı kuruldu.** 5 yeni tablo, RLS/grant/index/Realtime hazır; FriendsModal üç sekmeli, DmModal emoji ve Realtime kullanıyor.
6. **Davet akışı tamam.** 10 haneli davet kodu panoya kopyalanıyor, `/invite/:code` sayfası var; giriş sonrası `?next=` ile davete dönüş ve sunucuya katılım kodda.
7. **Kaldığın yerden açılış.** Son kanal ve sunucu localStorage'da tutuluyor.
8. **Görsel ve gezinme.** Yuvarlak sunucu ikonları, sunucu adı dropdown menüsü, ölçülen modal davranışları (860×656 profil, 3 sekmeli arkadaşlar) mevcut.
9. **Veritabanı tutarlılığı.** Şema değişiklikleri canlıya uygulandı, 11 tablo RLS'li; `supabase/schema.sql` kaynak dosyası aynı policy'lerle güncellendi.
10. **Build ve lint temiz.** 103 modül, hata yok.

### Açık / Faz 4–6'ya devredilenler

1. **Gerçek arkadaş/DM gönderimi Faz 6'da.** Yeni QA hesabı açılamadı — gerçek signup kotası **429** döndü. RLS simülasyonu geçti ama son kullanıcı hesabıyla arkadaş isteği, kabul ve DM teslimi ölçülmedi.
2. **Profil formu kaydırması.** Nova düzeltiyor; 1280×800 ölçümünde önizleme ve modal açıldı, formun kaydırma davranışı doğrulanmadı. Doğrulama sonrası bu madde kapatılmalı.
3. **500 kB chunk uyarısı Faz 5'te.** Paket büyüyor, kod bölme yok; ilk yükleme süresi ölçülmedi.
4. **Vercel redeploy hâlâ açık.** Önceki bölümdeki SPA/env düzeltmeleri push edildi ama yeni deploy tetiklenmedi/tamamlanmadı; üretimde b0.0.3 paketi ve `/invite/:code` rotası ölçülmedi.
5. **Mobil ölçüm eksik.** Yeni sunucu ayarları, profil, arkadaşlar ve DM modalları için 1280×800 dışında 375px / 320px ölçümü yapılmadı; 44px dokunma hedefleri ve üye kolonu maddesi Faz 5'te duruyor.

### Kritik

Yok.

### Kenar durumları (b0.0.3)

1. **F5 + token yenilemesi üst üste.** Given: sayfa yenilenirken `TOKEN_REFRESHED` gelir. When: iki hydrate yarışır. Then: `hydrationRef` yalnızca son çağrının `loading=false` yapmasına izin verir; bekleme ekranına gereksiz sıçrama olmaz. Canlıda 429 nedeniyle kullanıcıyla tekrar ölçülmedi.
2. **Yeni sunucu varsayılan kanalları.** Given: RLS'te `channels_insert_owner` yok ya da grant eksik. When: "Sunucuyu kur" çalışır. Then: sunucu satırı oluşur, kanal insert'i 403 döner ve konsola "Varsayılan kanallar eklenemedi" yazar. Bu turda policy eklendi; simülasyonda INSERT başarılı.
3. **Davet kodu ve anon okuma.** Given: 10 haneli kod üretildi, kullanıcı giriş yapmadı. When: `/invite/:code` açılır. Then: anon `server_invites` SELECT policy'si satırı okur; kod yanlışsa katılım olmaz. Anon SELECT simülasyonda geçti, tarayıcıda ölçülmedi.
4. **`?next=` ile davet.** Given: kullanıcı davet linkinden `/login`'e yönlendi. When: giriş başarılı. Then: uygulama `?next=` hedefine dönüp sunucuya katılımı tamamlamalı. Kodda var; gerçek oturumla doğrulanmadı.
5. **bio sınırı.** Given: profil formuna 161 karakterlik bio girildi. When: kaydet basılır. Then: şema `char_length(bio) <= 160` kontrolüyle reddeder; modal tarafında karşılık gelen hata mesajı ölçülmedi.
6. **Signup kotası.** Given: Supabase projesi ücretsiz kota ile yeni kullanıcı almıyor. When: QA hesabı açılmaya çalışılır. Then: 429 döner, kayıt akışı ilerlemez; arkadaş/DM canlı testi son kullanıcıya ertelendi (açık madde 1).
7. **DM Realtime aboneliği.** Given: DM modalı açık, iki kullanıcı yazışıyor. When: kapatılıp yeniden açılır. Then: aboneliğin temizlendiği varsayıyor; iki sekme teslimi gerçek projede ölçülmedi.

### Son söz (b0.0.3)

F5 sıçraması düzeldi, sunucu ve profil yönetimi ile arkadaş/DM tabloları RLS altına girdi; simülasyonda 11 tabloyu ve davet akışını gördüm. 429 yüzünden gerçek hesapla giriş yapamadım, üretim deploy'u da hâlâ eski paketi sunuyor — b0.0.3'ü "tamam" diye imzalamıyorum; Faz 6'da son kullanıcıyla ölçeceğim.

— Echo
