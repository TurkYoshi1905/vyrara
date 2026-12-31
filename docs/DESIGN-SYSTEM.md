# Vyrara Tasarım Sistemi

> Yer: `docs/DESIGN-SYSTEM.md` · Durum: Faz 0–4 teslim · **karar kaydı: b0.0.7 / 01.12.2026** (§13) · son yayın b0.0.6 / 30.11.2026
> Kısa tanım: Koyu zemin varsayılan, açık tema aynı token'larla tersinir; elektrik mavisi eylem, asit yeşili nabız. Mor yok, "AI kokusu" yok.
> Tagline: **Where the energy gathers.** · Şirket: **Vyrara Labs** · Sürüm kaynağı `src/version.ts` (Pulse); b0.0.7 / `2026-12-01` eşitlemesi Pulse devrinde, Kai sürüm dosyasına dokunmadı.

Bu belge `src/styles/tokens.css`, `global.css`, `auth.css`, `waiting.css`, `shell.css`,
`workspace.css`, `overlay.css` ve `src/components/BrandMark.tsx` içindeki kararları kayda geçirir;
drawer, modaller ve mesaj akışı da aynı kurallara bağlıdır. b0.0.5 ile DM sayfası, dosya
yükleme alanı, açık tema, dil seçimi, mesaj gruplaması ve profil modalı aynı çerçeveye oturur
(§10). b0.0.6 üye listesi durum gruplarını, kullanıcı panelini ve mesaj satırı estetiğini
§11'de kaydeder; DM düzeninin üç kolon ve `data-view` kuralları da aynı bölümdedir. b0.0.7
doğrulama ekranlarını, mesaj zamanını, link önizleme kartını ve şeffaf üye satırlarını §13'te
kaydeder; eski `/waiting` görsel kararları geçmiş kayıt olarak kalır. Metin sözleşmesi
`src/i18n/*` ve `src/hooks/useI18n.ts` üzerinden Kai'de durur. "Discord" bir ilham kaydıdır,
pazarlama dili değil (§8).

---

## 1. Renk token'ları ve anlamları

Tüm renkler `tokens.css` içinde `:root` üzerinde tanımlıdır. Bileşen dosyalarına yeni hex
sabitleri yazılmaz; gerekirse token eklenir.

| Token                    | Değer                  | Nerede kullanılır                                                                | Neden                                                                                                   |
| ------------------------ | ---------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `--bg-base`              | `#0B0E12`              | `body`, `.shell`, `.auth-panel`, doğrulama ekranları                             | En derin zemin. Hafif mavi-siyah; saf siyah değil ki katmanlar nefes alsın.                             |
| `--bg-surface`           | `#12161C`              | `.auth-card`, önizleme kartı, `.shell__channels`, `.rail__server`                | Bir üst katman. Panel ve kartların "masa" yüzeyi.                                                       |
| `--bg-elevated`          | `#171D25`              | `.btn--ghost`, `.channels__item:hover/.is-active`                                | Etkileşim yükseltisi.Hover/aktif durumda yüzeyi ayırmak için.                                           |
| `--bg-input`             | `#0E1319`              | `.field__control`, `.chat__composer`                                             | Giriş alanı. Zeminden biraz farklı, ama karttan daha koyu: odak çekmez.                                 |
| `--border`               | `#232B36`              | Tüm 1px ayırıcılar: `.auth-card`, `.chat__head`, önizleme kartı, üye satırı       | Yapısal çizgi. Görsel gürültü değil, hizalama aracı.                                                    |
| `--border-strong`        | `#303B49`              | `.btn--ghost` kenarı, `.rail__divider`, scrollbar thumb                          | Vurgulanması gereken ama renk taşımayan kenar.                                                          |
| `--accent-electric`      | `#3B82F6`              | `.btn--primary`, link, `.chat__send`, aktif rail, `.field__control:focus-within` | **Eylem ve yön rengi.** Tıklanabilir ve odakta olan her şey buraya gider.                               |
| `--accent-electric-soft` | `rgba(59,130,246,.14)` | Odak halkası (`box-shadow`), seçim, aktif rail zeminleri                         | Eylemin varlığını bağırarak değil fısıldayarak belli eder.                                              |
| `--accent-acid`          | `#B6FF3D`              | `.auth-eyebrow`, nabız çizgisi, `.chat__beta`                                    | **Sinyal ve enerji rengi.** Durum, beta etiketi, "şu an oldu" işaretleri. Asla büyük alanlara yayılmaz. |
| `--accent-acid-soft`     | `rgba(182,255,61,.10)` | Status chip zeminleri, primary hover ince halka                                  | Asit yeşilinin yumuşatılmış hali; metin okunurluğunu korur.                                             |
| `--text-primary`         | `#E8EEF5`              | Gövde metni, başlıklar, aktif kanal adı                                          | Ana okuma katmanı. Saf beyaz kullanılmaz (parlaklık yorgunluğu).                                        |
| `--text-secondary`       | `#B4C0CF`              | `.field__label`, ikincil açıklamalar                                             | Bir alt okuma katmanı.                                                                                  |
| `--text-muted`           | `#8B98A9`              | `.auth-card__head p`, meta satırlar, placeholder'lar                             | Meta veri. 4.5:1 kontrast sınırını korur; daha açık griye düşürülmez.                                   |
| `--danger`               | `#FF4D5E`              | `.auth-error`, `.channels__logout:hover`                                         | Hata ve çıkış. Kırmızı yalnızca gerçek hata/tehlikede.                                                  |
| `--success`              | `#3DDC84`              | Onay/başarı durumları (Faz 2)                                                    | OnayLANDI mesajları için; asit yeşili ile karıştırılmaz.                                                |

### Açık tema — `:root[data-theme='light']` (b0.0.5)

Koyu tema varsayılandır; açık tema aynı token **isimlerini** ikinci bir kök bloğunda tersine çevirir. Bileşenlerde hex ya da tema koşulu yazılmaz.

| Token grubu | Açık temadaki değer                                                                            | Kural                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Zemin       | `--bg-base: #F5F7FA`, `--bg-surface: #FFFFFF`, `--bg-elevated: #F0F3F7`, `--bg-input: #FBFCFE` | Katmanlar korunur; saf beyaz yalnızca yüzeyde.                              |
| Kenar       | `--border: #D8DEE7`, `--border-strong: #B9C2CE`, `--border-hover: #9AA6B4`                     | 1px çizgi dili değişmez.                                                    |
| Metin       | `--text-primary: #10151C`, `--text-secondary: #3C4855`, `--text-muted: #5C6875`                | 4.5:1 kontrast sınırı korunur.                                              |
| Eylem       | `--accent-electric: #3B82F6` (hover `#2F6FE0`), soft `%10`                                     | Mavi her iki temada da tıklanabilir anlamını taşır.                         |
| Sinyal      | `--accent-acid: #4C7A0C`, `--accent-acid-soft: rgba(76,122,12,.10)`                            | Asit yeşili beyaz zeminde okunabilmek için koyulaşır; büyük alana yayılmaz. |
| Durum       | Noktalar `--status-*` sabit; metin/kenar `--success-ink`, `--danger-ink`, `--status-idle-ink`  | Nokta rengi ile okunabilir mürekkep ayrılır.                                |
| Gölge       | `--shadow-panel: 0 18px 48px rgba(16,21,28,.14)`                                               | Koyu temadaki ağır gölge beyaz zeminde taşmaz.                              |

`color-scheme: light` yalnızca bu blokta açılır. Mor, çok renkli gradyan ve neon glow iki temada da yasaktır; "beyaz tema = farklı tasarım" değil, **aynı tasarımın başka zemini**dir.

### v0.2.6 güncellemesi — gradyan temalar ve kar

Yukarıdaki yasak v0.2.6 ile **kapsamı daraltılarak** güncellendi: altı koyu gradyan tema (`crimson`, `amber`, `emerald`, `azure`, `rose`, `violet`) eklendi. Kural artık şudur: gradyan **yalnızca** `--bg-gradient` zemin katmanında olur (`body` arka planı, iki uç da koyu); bileşenlerde gradyan, neon glow ve renkli parıltı hâlâ yasaktır. Her tema `--accent/--accent-hover/--accent-soft/--accent-ink` kanonik token'larını tanımlar; `--accent-electric*` bu token'lara alias'tır. Açık ve koyu tema aynen korunur (toplam 8 tema). `background-attachment: fixed` mobil repaint riski nedeniyle kullanılmaz. Kar yağışı (`Snowfall.tsx`) ayrı bir tercihtir (`vyrara.snow`), temanın parçası değildir; `prefers-reduced-motion` ve uygulama içi hareket azaltma durumunda çizilmez.

### Mor neden yok?

1. **Marka ayrışması:** Mor, sohbet/üretkenlik uygulamalarının varsayılan "AI gradyan" rengi
   hâline geldi. Mor gören kullanıcı ürünü jenerik bir AI aracı olarak okuyor; oysa Vyrara
   insanların toplandığı bir topluluk. Elektrik mavisi + asit yeşili bu görsel kalabalıktan
   ayrışan, "energy" tagline'ı ile uyumlu bir çift.
2. **Anlam netliği:** İki vurgu rengi iki ayrı işi yapar — mavi _eylem_, yeşil _sinyal_.
   Üçüncü bir vurgu (mor) hangi rengin neyi temsil ettiğini belirsizleştirir.
3. **Erişilebilirlik:** Koyu zeminde mor, mavi ile kontrast yarışına girer; özellikle
   `focus-visible` halkasının ayırt edilirliği düşer. Asit yeşili bu işi daha iyi görür.

**Kural:** `linear-gradient`/`radial-gradient` içinde mor tonu (`#6x`, `#7x`, `#8x` ağırlıklı
mor-menekşe), " Aurora / glow / gradient mesh" efektleri ve çok renkli arka planlar yasaktır.
Mevcut gradyanlar yalnızca **tek renkli, düşük opaklıkta** mavi bilgi katmanlarıdır
(`auth.css:18`, `auth.css:99`, `waiting.css:7`). Yenileri eklenmeden önce Faz 2 denetimi
maddesi #2'ye bakılmalı.

---

## 2. Tipografi ölçeği ve kullanımı

Fontlar `index.html` üzerinden yüklenir:

- `Space Grotesk` — 400, 500, 600, 700 → `--font-display`
- `Inter` — 400, 500, 600 → `--font-body`

Kural: **Başlıklar, etiketler, butonlar, sayısal/teknik meta veriler Space Grotesk;
paragraf, form alanı ve uzun metin Inter.** `letter-spacing` display'de negatif (-0.02em),
küçük etiketlerde pozitif (0.12–0.24em) kullanılır. Body genel ayarı: 14px / 1.5
(`global.css:13-22`).

| Rol                | Font          | Boyut                      | Ağırlık | Letter-spacing | Örnek kullanım                                                |
| ------------------ | ------------- | -------------------------- | ------- | -------------- | ------------------------------------------------------------- |
| Display / hero     | Space Grotesk | `clamp(32px, 3.6vw, 54px)` | 600     | -0.02em        | `.auth-brand__center h2` — _Where the energy gathers._        |
| Sayfa başlığı (H1) | Space Grotesk | 28–32px                    | 600     | -0.02em        | `.auth-card__head h1`, `.waiting-card h1`                     |
| Bölüm başlığı (H2) | Space Grotesk | 20px                       | 600     | -0.02em        | `.chat__empty h2`                                             |
| Panel başlığı      | Space Grotesk | 13–19px                    | 600     | 0.01em         | `.channels__head`, `.auth-brand__word` (19px / 0.24em)        |
| Etiket / eyebrow   | Space Grotesk | 10px                       | 600     | 0.14–0.18em    | `.auth-eyebrow`, `.channels__category`, `.auth-brand__bottom` |
| Status / beta chip | Space Grotesk | 9–10px                     | 600     | 0.12–0.14em    | `.chat__beta`, `.waiting-status`                              |
| Buton              | Space Grotesk | 13px                       | 600     | 0.01em         | `.btn`                                                        |
| Gövde              | Inter         | 14px                       | 400     | normal         | `body`, `.auth-brand__center p`                               |
| Form metni         | Inter         | 13px                       | 400–600 | normal         | `.field__control input`, `.chat__composer input`              |
| Yardımcı metin     | Inter         | 11–12px                    | 400     | normal         | `.field__hint`, `.chat__head-note`, `.waiting-card__foot`     |
| Prefix / vurgu     | Space Grotesk | 15px                       | 600     | normal         | `.field__prefix` (`@`)                                        |

**Kurallar**

- Başlıkta 3 satırdan uzun metin yazılmaz; kırpma `max-width: 12ch` ile yapılır.
- Açıklama paragrafı `max-width: 34ch` ile sınırlanır (`.auth-brand__center p`) — uzun satır okunmaz.
- `font-weight: 700` yalnızca marka kelimesi ve rail harflerinde kullanılır; her şeyi kalın yapmak enerjiyi öldürür.
- Kesme işareti, uzun tire ve üç nokta dışında "dekoratif" tipografi yok: emoji başlık, neon gölge, metin gradyanı yasak.

---

## 3. Ölçek, boşluk ve radyus kuralları

### Izgara ve sabit ölçüler

- **4px tabanlı boşluk:** 4 / 8 / 12 / 16 / 20 / 24 / 28 / 32 / 48 / 56. Mevcut CSS zaten bu ritmi izler (`gap: 10px` ve `18px` buton/ kart içi için kabul edilebilir istisnalar).
- `--rail-w: 72px` — sunucu rayı (PC).
- `--channels-w: 248px` — kanal listesi (PC).
- `--radius-sm: 4px` → input, buton, kanal satırı, notice/error kutusu.
- `--radius-md: 8px` → composer, rail kutuları.
- `--radius-lg: 12px` → auth/waiting kartları ve SettingsModal.
- Dikey ritim: başlık 56px (`.channels__head`, `.chat__head`), kart içi padding `clamp(26px, 3vw, 38px)`, panel padding `clamp(24px, 4vw, 64px)`.

### Keskinlik kuralı

- Varsayılan köşe **4px**'tir. "Daha yumuşak görünsün" diye radius büyütülmez; bunun yerine 1px kenar ve zemin katmanı kullanılır.
- **1px kenar**, `--border` veya `--border-strong` ile gelir. `box-shadow` yalnızca yüzü kaldırmak için kullanılır (`--shadow-panel`), renkli glow için değil.
- `border-radius: 99px` yalnızca **durum çipleri, avatar ve sunucu ikonları** için istisnadır: `.waiting-status`, `.chat__beta`, `.channels__avatar`, rail'deki sunucu rozetleri. Buton/kart/kanal asla pill olmaz.
- `BrandMark` zaten bu dili uygular: `strokeLinejoin="miter"`, `strokeLinecap="square"` (keskin V) + ince asit nabız çizgisi. Yuvarlak ikon kutuları markayla çelişir.
- Hover'da **radius değişmez** (bak: Faz 2 denetimi #4). Kanal aktif durumu `box-shadow: inset 2px 0 0 var(--accent-acid)` ile 1px çizgi olarak gösterilir; dolgu kutusu değil.

---

## 4. Hareket dili

Tek easing token'ı: `--ease: cubic-bezier(0.2, 0.8, 0.2, 1)` (`tokens.css:41`) — hızlı başlar, yumuşak oturur. "Bounce", "elastic" ve "spring" yok.

### Süre tablosu

| Hareket                          | Süre  | Easing              | Kaynak                                            | Kural                                                                  |
| -------------------------------- | ----- | ------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| Renk / kenar / gölge geçişi      | 160ms | `--ease`            | `.btn`, `.field__control`, `a`, `.channels__item` | Etkileşim geri bildirimi kısa olmalı.                                  |
| Yapısal durum (rail hover/aktif) | 180ms | `--ease`            | `.rail__server`                                   | Yalnızca border/color/background.                                      |
| Nabız çizgisi                    | 2.6s  | `--ease` (infinite) | `.pulse-line span`, `pulse-travel`                | Yatay kayma; sayfada **en fazla bir** nabız çizgisi.                   |
| Nokta yanıp sönme                | 1.4s  | `steps(4, end)`     | `.dots`, `dots-blink`                             | "Yazıyor" gibi bekleme durumları için.                                 |
| Boot nefesi                      | 1.9s  | `--ease`            | `.boot-screen__mark`, `boot-breathe`              | `opacity .6→1`, `scale .96→1.04` — abartılmaz.                         |
| Status ping                      | 2s    | `ease-out`          | `.waiting-status__dot`, `status-ping`             | 8px halka yayılıp kaybolur. Beklemeyi canlı tutar.                     |
| Bekleme süpürmesi                | 3.2s  | `--ease`            | `.waiting-progress span`                          | Belirsiz ilerleme; asla gerçek yüzde göstermiyormuş gibi davranmaz.    |
| Modal açılış (Faz 2)             | 180ms | `--ease`            | `.settings-modal`                                 | `opacity` + `translateY(8px)→0`; overlay 160ms fade. Scale efekti yok. |

### Hareket kuralları

- Yalnızca `transform` ve `opacity` animasyonlanır; `width`, `top`, `margin` animasyonu layout thrash yapar.
- Hover: renz/kenar değişimi + en fazla 1px `translateY` (`.btn:not(:disabled):active`). "Lift up -4px + gölge patlaması" yok.
- Focus: `:focus-visible { outline: 2px solid var(--accent-acid); outline-offset: 2px }` (`global.css:62-65`). Input odak halkası mavi soft (`box-shadow: 0 0 0 3px var(--accent-electric-soft)`) — ikisi aynı anda görünmez.
- `disabled`: `opacity: .55`, `cursor: not-allowed`, hover/active uygulanmaz (`global.css:57-60`).
- `prefers-reduced-motion: reduce` (`global.css:243-251`) tüm animasyon/transition'ı etkisiz kılar. Faz 2'de bu blok korunur; modal açılışında da `transform` yerine doğrudan görünürlük kullanılır. Focus halkası asla kaldırılmaz. b0.0.5'te Ayarlar → Görünüm → "Hareketi azalt" tercihi tarayıcıda saklanır ve medya sorgusuyla aynı sonucu verir; kullanıcı ikisinden birini açarsa hareket durur, focus halkası yine kalır.

---

## 5. İkon kullanımı

- Kaynak: Font Awesome **7.3.1**, `index.html:19-22` üzerinden CDN `all.min.css`. Yeni ikon paketi, SVG sprite veya ikon kütüphanesi eklenmez.
- Sınıf biçimi tutarlı: `fa-solid` / `fa-regular` + ikon adı. Örnekler mevcut kodda:
  - `fa-solid`: eylem/durum — `fa-arrow-right`, `fa-paper-plane`, `fa-circle-notch fa-spin`, `fa-triangle-exclamation`, `fa-plus`, `fa-hashtag`, `fa-right-from-bracket`.
  - `fa-regular`: nötr alan dekoru — `fa-envelope`, `fa-user`.
- **Ağırlık kuralı:** Bir görünümde aynı anlam için karışık ağırlık kullanılmaz (ör. iki farklı envelope). Form alanlarındaki nötr ikonlar `fa-regular`, buton ve durum ikonları `fa-solid` olsun.
- Boyut: kanal satırı 12px (sabit 14px kutu, `.channels__item i`), panel başlığı 10px, waiting hourglass 16px, geri kalan ikonlar 14–16px. İkon büyütülerek başlık yapılmaz.
- **Erişilebilirlik:**
  - Dekoratif/tek anlamlı ikonlarda `aria-hidden="true"` zorunlu (mevcut kodda doğru uygulanmış).
  - İçeriği yalnızca ikon olan butonlarda `aria-label` veya `title` zorunlu: `.rail__add`, `.channels__logout`, `.chat__attach`, `.chat__send`, `.field__toggle` — hepsi mevcut kodda örnek.
  - `fa-spin` ikonlar `aria-hidden="true"` olur; yükleniyor bilgisi metinde verilir ("Bağlanıyor", "Kontrol ediliyor").
  - `BrandMark` zaten `aria-hidden="true" focusable="false"` ile dekoratiftir; marka adı her zaman yanındaki metinde (`VYRARA`) geçer.
- Emoji ikon kullanımı yasaktır (rail'deki `⚡` geçici yer tutucudur; Faz 2'de `fa-bolt` ile değiştirilir). b0.0.5 yükleme alanında `fa-upload` (eylem), `fa-image` (boş önizleme), `fa-circle-notch fa-spin` (yükleniyor) kullanılır; dil seçiminde bayrak emoji'si yerine düz metin (`Türkçe` / `English`, kısa kod `TR` / `EN`) tercih edilir.

---

## 6. Responsive strateji

### PC (≥ 761px) — 3 kolon

```
[rail 72px] [channels 248px] [chat 1fr]
```

`.shell { display:grid; grid-template-columns: var(--rail-w) var(--channels-w) 1fr; height:100dvh; overflow:hidden }` (`shell.css:1-8`). Her kolon kendi içinde dikey kaydırılır; sayfa geneli kaydırılmaz.

### Mobil (≤ 760px) — alt tab + drawer

- `.shell__rail` yatay alt tab çubuğuna döner: `grid-row: 2`, `height: 64px`, `border-top: 1px solid var(--border)`, yatay `overflow-x: auto` (`shell.css:334-351`).
- `.shell__channels` gizlenir (`display: none`) — **Faz 2'de bu bir drawer'a dönüşür**: `.chat__head` içine `fa-bars` ikonlu, `aria-label="Kanalları aç"` ve `aria-expanded`'lı bir tetikleyici eklenir; kanal listesi `position: fixed` + `transform: translateX(-100%)` ile açılır, overlay dış tıklama ile kapatılır. Kanal seçildiğinde drawer kapanır, odak tetikleyiciye döner.
- `.chat__head-note` mobil de gizlenir; kanal adı ve beta rozeti kalır.
- Composer marjları 12px'ye iner (`shell.css:372-374`). b0.0.5'te DM sayfası mobilde alt gezinmenin "Arkadaşlar" sekmesinden açılır; masaüstünde logo kısayolu aynı yüzeye götürür. İki kırılma noktası da 44px dokunma hedefi ve `env(safe-area-inset-bottom)` kuralına bağlıdır.
- Auth tarafında kırılma noktası **900px**: iki kolon tek kolona düşer, marka paneli yatay şeride dönüşür, `auth-brand__center` ve `__bottom` gizlenir (`auth.css:268-296`). 380px altında marka kelimesi 16px / 0.18em'e iner.

### Dokunma ve güvenlik alanı

- Tüm tıklanabilir alanlar **en az 44 × 44px** olmalı. PC'de 44px olan `.rail__brand/.rail__server/.rail__add` mobilde 40 × 40'a düşürülüyor (`shell.css:353-358`) — Faz 2'de görsel kutu 40 kalabilir ama hit alanı `::after` ile 44px'e çıkarılmalı. `.channels__item` (36px), `.channels__logout` (7px padding), `.chat__attach/.chat__send` (4px padding), `.field__toggle` (6px padding), `.btn--quiet` (40px) aynı düzeltmeyi bekliyor.
- `index.html` zaten `viewport-fit=cover` kullanıyor. Alt tab ve composer için:
  ```css
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  ```
  Üstte güvenlik alanı gerektiren tam ekran katmanlarda `env(safe-area-inset-top)` kullanılır.
- Yükseklik birimleri `dvh` (mobil tarayıcı chrome'u sorununu önler); `100vh` kullanılmaz.
- Dokunmatik cihazlarda hover'a bağımlı durum olmaz: hover stilleri `@media (hover: hover)` ile sınırlandırılabilir; aktif durum her cihazda görünür kalır.

---

## 7. SettingsModal kuralı (Faz 2)

Ayarlar tam ekran **değildir** (Faz 2). Arkadaki uygulama blur ile görünür ve donuklaşır; modal genişlikte ~%60-65, yükseklikte ~%82, toplam alanın yaklaşık yarısını kaplar — aşağıdaki `max-width: min(860px, 92vw)` / `max-height: 82dvh` ölçüleri bu oranı tarif eder.

```css
.settings-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(11, 14, 18, 0.72);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

.settings-modal {
  width: 100%;
  max-width: min(860px, 92vw);
  max-height: 82dvh;
  overflow-y: auto;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-panel);
}
```

**Davranış kuralları**

- Overlay her zaman `createPortal` ile `document.body` altına render edilir; `.shell` içinde kalmaz (z-index ve blur doğru çalışsın diye).
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` başlık id'sini gösterir.
- Açılışta odak ilk etkileşimli öğeye (genelde kapat butonu veya ilk sekme) taşınır; kapanışta **önceki odak noktasına geri döner**.
- **Focus trap:** `Tab` / `Shift+Tab` modal içindeki odaklanabilir öğeler arasında döner; dışarı çıkmaz.
- **Escape** ile kapanır; overlay'in boş alanına tıklama (`event.target === overlay`) ile kapanır. Modal içine tıklama kapatmaz.
- Açıkken `document.body.style.overflow = 'hidden'` (scroll lock); kapanışta eski değer geri yüklenir.
- Başlık satırı 56px, 1px alt kenar; içerik bölümleri 24px padding, 1px ayırıcı. Sağ üstte `fa-xmark` ikonlu kapat butonu 44 × 44px ve `aria-label="Ayarları kapat"`.
- Sekmeler: "Hesap", "Profil", "Görünüm", "Güvenlik", "Hakkında" — altı çizgi asit yeşili 2px, dolgu yok (`.channels__item.is-active` mantığı). Sunucu ayarları ayrı modalda: Genel, Kanallar, Üyeler, Roller; yalnızca owner/admin görür.
- `prefers-reduced-motion` altında fade/translate uygulanmaz.
- Mor gradyan, cam görünümlü neon kart, "ayarlarınızı yönetin" tarzı giriş metni yok. Başlık düz: **"Ayarlar"**, alt metin: **"Kendi alanın."**
- Profil modalında bio (160 karakter), `avatar_url`, `banner_url` ve durum yanında canlı önizleme durur; kullanıcı adı `readOnly` — değişmez alan gibi gösterilir, kandırmaz.
- Kategori başlığı büyük harf, 10px etiket, sağda daralt/genişlet ok ve `+`; `+` yalnızca o kategoriye kanal açar. `CreateChannelModal` iki sekme: Kanal / Kategori; kanal yazılı veya sesli olur, kategori seçimi listeden yapılır.
- Sunucu silme "Tehlikeli Bölge" altında, `--danger` renkli ayrı bir eylemdir. Buton adı yazarak onaylanmadan aktif olmaz; metin "Bu işlem geri alınamaz." der, yuvarlak kapaklı vaat yok.
- b0.0.5 ekleri: Görünüm sekmesinde Koyu/Açık tema ve yoğunluk/hareket; Hesap sekmesinde Türkçe/İngilizce dil; Profil sekmesinde avatar/banner yükleme. Seçimler anında uygulanır, "Kaydedildi." düz metinle bildirilir; onay modalı veya kutlama yok. Tema kök elemana `data-theme`, dil `lang` olarak yansır.

---

## 8. "AI kokusu" kontrol listesi

Kural: kullanıcıya bir şey anlatıyorsak **somut, doğrulanabilir ve şu anki durumu söyleyen** bir cümle kurarız. Sıfat ve vaat yerine gerçek bilgi.

### Yasaklı kelime / kalıplar ve yerine kullanılacaklar

| Yasak                                              | Neden koku yapar                       | Yerine (gerçekçi mikro-metin)                                             |
| -------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| "Welcome to the future..." / "Geleceğe hoş geldin" | Boş vaat, hiçbir bilgi taşımaz         | "Yeniden hoş geldin." · "Kaldığın yerden devam et."                       |
| "Discover / Keşfet" (genel)                        | Kılavuzsuz merak çağrısı               | "Kanallar Faz 2'de açılıyor."                                             |
| "Seamless / Sorunsuz / Kusursuz deneyim"           | Övünen sıfat, ölçülemez                | "Dört bilgi, sonra sıra sende."                                           |
| "Empower / Güçlendirir / Unlock / Açığa çıkar"     | Pazarlama dili                         | "Başvurun masada. Onay düğmesine basıldığında kapı kendiliğinden açılır." |
| "AI-powered / Akıllı / Yeni nesil / Next-gen"      | Ürünü yanlış kategoriye sokar          | "İnsanlar, kanallar ve konuşmalar — tek bir nabızda."                     |
| "Elevate / Transform / Devrim / Game-changer"      | Abartı                                 | "Şimdilik nabız atıyor. İlk mesaj için biraz bekle."                      |
| "Intuitive / Dynamic / Robust arayüz"              | Mühendis sıfatı, kullanıcıya değmez    | "3-20 karakter · küçük harf, sayı, _"                                     |
| "Sınırsız olanaklar / Bir dünyayı keşfet"          | Sonsuzluk iddiası, sahte               | "Supabase bağlantısı henüz yok. `.env.local` dosyasını doldur."           |
| "Başarıyla tamamlandı! 🎉"                         | Emoji + ünlem + tek kullanımlık sevinç | "Başvuru gönderildi."                                                     |
| "Lütfen bekleyin..." (belirsiz)                    | Ne kadar, ne olduğu belli değil        | b0.0.7: "E-postanı doğrula." + "Yeniden gönder"                            |
| Mor gradyan / glow / aurora arka plan              | Görsel AI kokusu                       | Düz `--bg-base` + 1px `--border` + tek renkli düşük opaklık               |
| Simetrik 3 kartlı "feature grid"                   | Şablon düzen                           | Tek kart, sol hizalı, `max-width: 34ch` açıklama                          |
| İkon + büyük sayı + "Akıllı X" etiketi             | Dashboard klişesi                      | Etiket yerine düz metin: `REALTIME · COMMUNITY`                           |
| "Discord gibi / Discord tarzı" (pazarlama dili)    | Başka ürünün adıyla kimlik ödünç alma  | "Vyrara düzeni." İlham kaydıdır, taklit değil; ürün adı gibi sunulmaz.     |

### Geçer mikro-metin örnekleri (mevcut kod)

- Eski kayıt (b0.0.5–b0.0.6): `// KAYIT · TESTER BAŞVURUSU`, `// TESTER KAPISI`, "BAŞVURU BEKLEMEDE" — teknikti ama kapı kalktı; yeni metinde kullanılmaz.
- `// GERİ DÖNÜŞ`, `// 404 · SİNYAL YOK`, "E-postanı doğrula.", "Yeniden gönder" — teknik, kısa, bağlamlı.
- "Yerini al." / "Sıra sende." / "Burası boş bir kanal." — fiilimsi, iki kelime, net.
- "Kaldığın yerden devam et." — samimi ama vaat değil.
- "Kanallar Faz 2'de açılıyor" — ürünün eksikliğini saklamaz.
- "Bağlanıyor" / "Kontrol ediliyor" / "Gönderiliyor" — fiil + `fa-circle-notch fa-spin`, açıklama ikonla değil metinle.
- "Vyrara Labs · Beta b0.0.5 · Where the energy gathers." — imza, tek satır, abartısız.

### Kontrol (her yeni metin/CSS için)

- [ ] Cümlede "gelecek, keşfet, güç, akıllı, sorunsuz, sınırsız, deneyim" geçiyor mu? → değiştir.
- [ ] Metin bir şeyi **olduğu gibi** söylüyor mu? (hata, eksiklik, sayı, süre, durum)
- [ ] İki sıfattan fazla yan yana geliyor mu? → birini sil.
- [ ] Ünlem, emoji veya "..." ile duygu mu aranıyor? → düz nokta koy.
- [ ] Arka planda mor/çok renkli gradyan var mı? → kaldır.
- [ ] Dekoratif ikonda `aria-hidden`, ikonlu butonda `aria-label` var mı?
- [ ] Dokunma hedefi 44px+, kontrast en az 4.5:1 mi?
- [ ] Metin sözlükten mi geliyor (`t('alan.anahtar')`), yoksa bileşene mi gömüldü?
- [ ] Çeviri insan yazdığı gibi mi? ("Hesap ayarlarınızı yönetin" gibi makine kokulu cümle yok mu?)
- [ ] Açık temada da aynı hiyerarşi, aynı 1px çizgi ve aynı kontrast var mı?
- [ ] "Discord" pazarlama dili olarak mı geçiyor? → "Vyrara düzeni." de, ürün adı ödünç alınmaz.

---

## 9. Mevcut CSS'e tasarım denetimi — Faz 2 denetiminden kalan 5 madde

1. **Renk sabitlerini token'laştır — `tokens.css`, `shell.css`, `global.css`, `auth.css`.**
   Şu anda dosyalara dağılmış hex'ler var: `shell.css:19` `#090c10`, `shell.css:164` `#0f1319`, `global.css:87` `#3d4a5a`, `global.css:177` `#4f90ff`, `auth.css:159` `#ff9aa4`, `auth.css:221` ve `shell.css:315` `#5f6c7c`. Bunlar `--bg-rail`, `--bg-userbar`, `--border-hover`, `--accent-electric-hover`, `--danger-soft`, `--text-placeholder` olarak `:root`'a taşınır; bileşenler token kullanır. Amaç: mor dahil yeni bir renk "bir kez" eklenip kalmış olmasın.

2. **Dekoratif gradyanları sadeleştir — `auth.css:17-19`, `auth.css:98-101`, `waiting.css:6-9`.**
   Üç ayrı yerde radyal/mavi gradyan var. Faz 2'de bunlar tek renkli, çok düşük opaklıkta (`≤ .06`) tek katmana indirilir ya da tamamen kaldırılır; `auth-brand::before` grid deseni maskesiyle birlikte korunabilir ama opaklığı 0.22 → 0.16'ya çekilir. Kural: yüzey düz kalır, derinlik 1px kenar ve gölge ile kurulur. Mor gradyan hiç eklenmez.

3. **Dokunma hedeflerini 44px'e çıkar — `global.css:194-199`, `shell.css:122-138`, `shell.css:198-206`, `shell.css:318-326`.**
   `.btn--quiet` 40px, `.channels__item` 36px, `.channels__logout` 7px padding, `.chat__attach/.chat__send` 4px padding, `.field__toggle` (`auth.css:231-239`) 6px padding. Görsel boyutları koruyup `::after { position:absolute; inset:-8px }` ile hit alanı büyütülür; ebeveynlere `position: relative` eklenir. Mobil rail kutuları (`shell.css:353-358`) 40px görsel / 44px hit olur.

4. **Mobil kanal drawer'ını kur ve radius'u sabitle — `shell.css:334-375`, `shell.css:48-60`.**
   `.shell__channels { display:none }` geçici çözüm; Faz 2'de drawer + overlay + `aria-expanded` tetikleyici gelir, alt tab'a `padding-bottom: calc(8px + env(safe-area-inset-bottom))` eklenir. Ayrıca `.rail__server:hover/.is-active` içindeki `border-radius: 14px` kaldırılır (`shell.css:50,56`): hover/aktif yalnızca `border-color` ve `box-shadow: inset 2px 0 0 var(--accent-acid)` ile gösterilir. Radius hover'da değişmez — keskinlik kuralı.

5. **Composer odak ve devre dışı durumunu form alanlarıyla eşitle — `shell.css:291-330`.**
   `.chat__composer` içinde `:focus-within` yok; oysa `.field__control:focus-within` (`auth.css:202-206`) mavi kenar + 3px soft halka uyguluyor. Aynı kural composer'a eklenir, ayrıca `.chat__composer:has(input:disabled)` için `opacity: .6` ve `cursor: not-allowed` tanımlanır. Mesajlar açıldığında input artık pasif olmadığı için bu stiller geçişi sorunsuz yapar; ikonlar `.fa-paper-plane` / `.fa-circle-plus` olarak kalır, yeni ikon kütüphanesi gelmez.

Not: §9 maddelerinden 1 (token'laştırma) ve 3'ün bir kısmı (ikincil hit alanları) b0.0.5'te kapatıldı; 2, 4 ve 5 izlemeye devam ediyor.

---

## 10. b0.0.5 görsel kararları

### DM sayfası

Logo tıklamasıyla açılır; arkadaş/istek listesi ile sohbet aynı yüzeyde durur. İki kolonu ayıran 1px `--border`, kanal panelindekiyle aynıdır; yeni bir renk veya kart stili eklenmez. Composer kanal mesajlarıyla aynı 4000 karakter sınırını, gönder ikonunu ve `CANLI` rozetini kullanır. Boş durum metni durumu söyler: "Henüz sohbet yok. Bir arkadaş seç ve başla." Mobilde alt gezinmenin "Arkadaşlar" sekmesi bu yüzeye açılır.

### Mesaj listesi

Aynı yazarın art arda gelen mesajları gruplanır: ilk satırda ad + zaman, devam satırlarında yalnızca metin kalır; avatarlyı tekrar tekrar basmak gürültü yapar. Hover yalnızca yüzeyi bir tık yükseltir (`--bg-elevated`); gizli düğme yığını, renkli vurgu, gölge patlaması yok. Kanal panelindeki gereksiz üst boşluk kaldırıldı; mesajlar panelin tepesine oturur. Asit yeşili hâlâ yalnızca aktif kanal çizgisi ve `CANLI` rozetindedir.

### Dosya yükleme / profil görseli

`AvatarUpload` kutusu keskin (4px radius, 1px `--border`); önizleme yuvarlak, banner dikdörtgen kalır — yuvarlaklık yalnızca avatar/sunucu ikonu istisnasıdır. "JPG, PNG, WEBP veya GIF · en fazla 5 MB" düz metindir, vaat değildir. Yükleniyor durumunda `fa-circle-notch fa-spin` + "Yükleniyor"; hatada `--danger` metin. Dosya seç butonunun görsel boyutu ne olursa olsun hit alanı 44px'tir. Üye listesinden açılan profil modalı aynı önizlemeyi ve alanları kullanır; kullanıcı adı salt-okunur görünür, kandırmaz.

### Tema, dil ve Realtime

Koyu tema varsayılan, açık tema §1'deki token inversiyonu; geçişte renk/kenar 160ms içinde döner, layout zıplaması olmaz. Dil TR/EN'dir; kullanıcıya iki dil kendi adıyla görünür (`Türkçe` / `English`). Seçimler kök elemana `data-theme` ve `lang` olarak yansır, tarayıcıda saklanır. Arayüzde gömülü metin yoktur: tüm metinler `t('alan.anahtar')` ile gelir; çeviriler kısa, somut ve iki dilde eşit anahtarlara sahiptir (bkz. `src/i18n/`).

Polling kaldırıldı: profil değişiklikleri Realtime ile gelir. Bekleme durumunda ilerleme çubuğu "belirsiz ilerleme" olarak kalır; sahte yüzde gösterilmez. "Durumu yenile" düğmesi `fa-rotate` ile manuel kontrol olarak durur, otomatik zamanlayıcı gizlenmez ama görsel nabız üretmez. **b0.0.7 devri:** bu bekleme ekranı (/waiting) kaldırıldı; ilerleme çubuğu, status ping ve "Durumu yenile" yalnızca geçmiş kayıttır. Yeni doğrulama ekranı talimat + "yeniden gönder" kullanır (§13).

---

## 11. b0.0.6 görsel kararları — 30.11.2026

> Sürüm ve tarih `src/version.ts` kaynağından gelir (b0.0.6 / 2026-11-30, Pulse). Bu bölüm o
> sürümün çalışma alanı görsel kararlarını kaydeder.

### Dört durum grubu

- Dört durum modeli: **Online** (yeşil), **Idle** (sarı), **Do Not Disturb** (kırmızı),
  **Invisible** (gri). Üye listesi `online / idle / dnd / invisible` diye dört gruba ayrılır;
  "uzakta" ve "çevrimdışı" kovası kaldırılır. `groupOf()` doğrudan `member.status` döndürür.
  Düzen ilham olarak benimsendi; "Discord" pazarlama dili değildir (§8 kuralı). b0.0.7'de
  satır zeminleri şeffaftır, grubu 1px ayırıcı ve başlık taşır (§13).
- Grup başlığı: büyük harf, Space Grotesk 10px / 600 / 0.14em, solda grup ikonu, sağda sayaç.
  İkonlar `fa-circle`, `fa-circle-half-stroke`, `fa-circle-minus`, `fa-circle` (gri). Renk
  `--status-*` token'larından gelir; başlığa mor veya gradyan karışmaz.
- Başlıklar TR/EN üretimi `useI18n().language` üzerinden yapılır. Kai sözlüğe
  `status.groupOnline / groupIdle / groupDnd / groupInvisible` anahtarlarını eklediğinde düz
  metin eşlemesi `t()` çağrılarına döner; gömülü metin kalıcı olmaz.
- Arama dört grubun tamamını filtreler; eşleşme olmayan grubun başlığı gizlenir, boş sonuç
  `t('shell.noMembers')` ile söylenir.

### Kullanıcı paneli

- İki satır: üstte 44 × 44px avatar tetikleyicisi (durum rozeti sağ altta, 2px
  `--bg-elevated` halka), yanında görünen ad ve `@kullanıcı`; altta dört 44px eylem —
  arkadaşlar, DM, ayarlar, çıkış. Durum menüsü avatar tetikleyicisine bağlıdır.
- Rozet `--status-online / idle / dnd / invisible` renklerini kullanır; hover eylem ikonları
  `--accent-electric`, çıkış `--danger`. Caret, id-badge ikonu ve beşinci eylem kaldırıldı.
- Profil açma kimlik satırındaki ad düğmesinden, DM `/dm` rotasından yürür; ilgili tüm ikonlar
  `aria-label`/`title` taşır, dekoratif ikonlar `aria-hidden`.

### Mesaj akışı ve kapak

- Kanal akışı `--bg-base` (`#0B0E12`), mesaj satırı `--bg-surface` (`#12161C`); açık temada
  aynı token inversiyonu geçerli, bileşene hex yazılmaz.
- Kendi mesajında 2px iç mavi kenar (`inset 2px 0 0 var(--accent-electric)`). Asit yeşili
  yalnızca aktif kanal çizgisi ve CANLI rozetinde kalır; mesaj kenarından çekildi.
- Aynı yazarın art arda mesajları gruplanır: avatar gizli, ad/zaman yalnızca ilk satırda,
  devam satırlarında zaman gutter'da hover ile belirginleşir. Hover zemin `--bg-elevated`,
  kendi mesajında mavi tonlu; gizli düğme yığını ve gölge patlaması yok.
- Profil kapak görseli 17:6 (680 × 240 referansı), `aspect-ratio: 17 / 6`; sabit piksel
  yükseklik kullanılmaz. Avatar daire, kutular keskin kalır.
- `data-density='compact'`, `data-theme='light'` ve `data-reduce-motion='true'` aynı kurallara
  bağlıdır. 768 ve 420px kırılmalarında 44px dokunma hedefi, 1px kenar ve güvenli alan
  (`env(safe-area-inset-*)`) korunur.

### Devir notu

- `SettingsModal` form state'i her `profile` değişiminde sıfırlanıyor. Dosya Kai/Nova ortak
  olduğu için b0.0.6 paketinde dokunulmadı; Kai raporuna devredildi.

---

## 12. b0.0.6 · DM üç kolon, sunucu rayı ve profil görünürlüğü

> Karar kaydı Kai; görsel uygulama Nova; doğrulama Echo. Sürüm b0.0.6 / 30.11.2026
> (`src/version.ts`). Bu bölüm yeni sürüm bildirmez, §11'in devamıdır.

### Avatar tek kaynak

- `src/components/ui/Avatar.tsx` sözleşmesi sabit: `{ src?, name, status?, size?, shape?,
showStatus?, className? }`. Kök `avatar avatar--circle|squircle` (+ `avatar--status`),
  içerik `avatar__image` ya da `avatar__initial`, rozet `avatar__status status-*`.
  Sınıf adları sözleşmedir; Nova başka isim türetmez.
- Kişiler daire, sunucular squircle ayrımı korunur. Görsel yoksa harf fallback'i çalışır;
  `src` varsa `<img>` dekoratiftir (`alt=""`, `aria-hidden="true"`).
- **Durum rozetini yalnızca Avatar üretir.** Eski `.dm-list__avatar::after`,
  `.message__avatar::after`, `.settings-member__avatar::after`, `.member-row__dot` ve
  `.user-panel__status` noktaları Nova tarafından kaldırılır; aksi halde çift nokta görünür.
  `status-*` sınıfları kökte ve rozette kalır; renk `--status-*` token'larından gelir.
- Görünürlük alanları: kullanıcı paneli, üye listesi, kanal mesajları, DM arkadaş/istek
  satırları, sohbet başlığı ve kendi mesajı, `DmModal`, `FriendsModal`, `ProfileModal`
  (kapak/banner varsa) ve `UserProfileModal`. Profil kapayı 17:6 oranında kalır.

### Ray ve DM düzeni

- `ServerRail` opsiyonel `homeActive` / `showDmLabel` alır, ikisi de varsayılan `false`;
  AppShell görünümü değişmez. `homeActive` markaya `is-active`, `aria-current="true"` ve
  çevrilmiş `title` verir. `showDmLabel` dikey `DM` imzasını (`server-rail__dm-label`,
  dekoratif) üretir.
- DM üç kolon: ray / liste / sohbet. Mobilde `<div className="dm-mobile-rail">` içindeki
  yatay ray ≤768px'de görünür, masaüstünde gizlidir. `data-view="list" | "chat"` korunur.
- Sayaçlar `dm-list__count`; istek satırında sabit `status-online` kalkar, gerçek üye
  durumu kullanılır. Composer yalnızca `dmId` hazırken aktif. `onHome` aktif sohbeti
  kapatır, mobil görünümü list'e döner.

### Metin ve veri sözleşmesi

- `dm.*` ve `status.group*` anahtarları tr/en'de birebir; sözlük 124 anahtara çıktı.
  `TranslationKey = keyof typeof tr` ve `any` yasağı korundu.
- DM ekranındaki gömülü metinler — geri dönüş, kullanıcı adı placeholder'ı, emoji,
  mesaj etiketi, sunucu etiketleri, hatalar ve "Sen" — `t()` üzerinden gelir.
- Arkadaş isteği satırındaki avatar, `requester` gömülü select'inden gelen `avatar_url`
  ve gerçek `memberStatus` alanlarını kullanır; istek durumu (`pending`) ile üye durumu
  ayrı tutulur.

---

## 13. b0.0.7 — Doğrulama ekranları, mesaj ve üye kuralları (01.12.2026)

> Karar kaydı Kai; görsel uygulama Nova; doğrulama Echo. Sürüm kaynağı `src/version.ts`
> (Pulse): `b0.0.7` / `2026-12-01` eşitlemesi Pulse'da, Kai sürüm dosyasına dokunmadı.
> Rota/kapı sözleşmesi `docs/ARCHITECTURE.md` §3, §4 ve §10'da; kod `src/lib/auth-flow.ts`.

### Yeni auth yüzeyleri

- `/waiting` ve `WaitingPage` kalktı; ilerleme çubuğu, status ping ve "Durumu yenile" geçmiş
  kayıt olarak kalır (`waiting.css` Nova tarafından kaldırılır). Yeni ekranlar:
  `/verify-email`, `/auth/callback`, `/forgot-password`, `/reset-password`.
- Aynı auth dili korunur: `--bg-base` zemin, 1px `--border`, `--radius-lg` kart, mavi eylem,
  asit yeşili yalnızca sinyal. Bekleme kartı yerine **talimat kartı**: e-posta adresi, kısa
  "E-postanı doğrula." metni, "yeniden gönder" eylemi. Sahte yüzde/sayaç yok.
- `/auth/callback` bir geçiş ekranıdır: `fa-circle-notch fa-spin` + "Oturum açılıyor." ya da
  "Şifre sıfırlanıyor." — karar metni yazılmaz, yönlendirme yapılır. Hata durumunda
  `--danger` metin + `/verify-email`'e dönüş.
- `/reset-password` yeni şifre + onay alanı; kaydet düğmesi mavi, hata `--danger`. Başarıda
  kutlama/emoji yok, doğrudan `/app`.

### Mesaj zamanı ve linkler

- Zaman damgası **`GG.AA.YYYY HH:mm:ss`**: sıfır dolgulu sayısal parçalar, dil bağımsız.
  `toLocaleTimeString`, `Intl`, AM/PM ve TR/EN ayrımı kullanılmaz; aynı mesaj iki dilde aynı
  görünür. Space Grotesk, `--text-muted`, sabit genişlikli hizalama; gutter'da hover yok.
- Metin içindeki URL'ler `--accent-electric` mavi link olur; `target="_blank"` +
  `rel="noopener noreferrer"`, `:focus-visible` asit yeşili 2px halka. Altı çizgi yalnızca
  hover/focus'ta; link tıklama alanı 44px'ten küçük olmaz.
- Linkin altında/yanında **önizleme kartı**: `--bg-surface` zemin, 1px `--border`,
  `--radius-sm`, daraltılmış başlık/açıklama, varsa küçük görsel; kartın kendisi tıklanabilir
  ama içerik metni düz metindir. `dangerouslySetInnerHTML` yok; HTML enjeksiyonu olmaz.
  Mor/gradyan/siyah kutu reklam stili yok.

### Sunucu rayı ve üye listesi

- Sunucu rayı okuma/DOM sırasının başındadır: masaüstünde ilk (sol) kolon, mobilde üstteki
  yatay şerit; DM ekranında da aynı ray korunur (§12 üç kolon sözleşmesi değişmedi).
  Üstte olmak "daha fazla yer kaplamak" değildir; `--rail-w` ve 44px hit alanları korunur.
- Üye listesi satırları **şeffaf**: satır kartı/dolgu/zemin yok. Yalnızca hover'da
  `--bg-elevated`; yapı 1px ayırıcı, büyük harf grup başlığı ve sayaçtan gelir. Avatar +
  iki satır metin (görünen ad / `@kullanıcı`) aynen kalır; durum rozeti yalnızca Avatar
  bileşeninden gelir (§12).

### Metin ve devir

- Yeni metinler önce `src/i18n/tr.ts`'ye, birebir anahtarla `en.ts`'ye girer; bileşene gömülü
  metin yok, `any` yok. Rota yolu `AUTH_ROUTES`'ten, e-posta dönüş adresi `emailRedirectUrl`'den
  okunur.
- "Discord" ilham kaydı olarak tarihsel bölümlerde durur; arayüzde, README'de veya pazarlama
  dilinde ürün adı gibi kullanılmaz — **ilham var, taklit yok**.

**Sahiplik.** Kai: karar kaydı (bu bölüm + `ARCHITECTURE.md` §10) ve `src/lib/auth-flow.ts`.
Nova: auth ekran stilleri, `waiting.css` kaldırılması, link/önizleme kartı, şeffaf üye satırı.
Rex: e-posta şablonları ve redirect allowlist (şema değişmez). Pulse: sürüm zinciri + SPA
rewrite doğrulaması. Echo: dört rota, iki dil × iki tema, mesaj formatı ve link güvenliği.
