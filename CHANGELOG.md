# Değişiklik Günlüğü

## v0.2.7 - 1 Ocak 2027

### Yenilikler

- **Discord şablon içe aktarma:** Bir Discord sunucu şablonu bağlantıyla içeri aktarılabilir; kategori ve kanallar tek seferde oluşturulur.
- **Zengin mesaj kartları:** Ses, video ve kod mesajları artık özel kartlarla görüntülenir. Dosya indirmelerinde işlem öncesi onay penceresi gösterilir.
- **`/download` sayfası:** Windows x64 ve x86 kurulum dosyaları ile Android APK tek sayfadan indirilebilir.
- **Canlı üye sayacı:** Karşılama sayfasında güncel toplam üye sayısı canlı gösterilir.

### İyileştirmeler

- **Android indirme bildirimleri:** İndirmeler sistem DownloadManager üzerinden ilerleme bildirimiyle izlenebilir.
- **Mobil gezinme:** Kaydırma (swipe) ile sayfalar arası geçiş hızlandırıldı; safe-area düzeltmeleriyle başlık ve paneller durum çubuğu ve ekran kenarlarının altına girmiyor.
- **Gerçek ses seviyesi:** Mikrofon ve çıkış ses düzeyi artık gerçek cihaz seviyesini yansıtır; seviye göstergeleri doğru ölçümle çalışır.

### Düzeltmeler

- **Bildirim izni:** Bildirim izin akışı düzeltildi; gereksiz dosya izni kaldırıldı. İzinler artık yalnız gerektiğinde isteniyor.
- **Performans:** Donma ve titreme (flicker) sorunları giderildi; arayüz geçişleri daha akıcı.

### Güvenlik ve Gizlilik

- **Süresi dolmuş hesap temizliği:** Süresi dolmuş ve kullanılmayan eski hesap kayıtları otomatik temizlenir.
- **Çok dilli Gizlilik Politikası:** Gizlilik Politikası artık Türkçe, İngilizce, Almanca, Azerbaycan Türkçesi ve Rusça olmak üzere beş dilde kullanılabilir.

## v0.2.6 - 31 Aralık 2026

### Yenilikler

- **Altı gradyan tema:** Ayarlar → Görünüm'e siyah zeminden kırmızı, sarı, yeşil, mavi, pembe ve mora akan altı tema eklendi. Koyu ve açık tema korunur (toplam 8 seçenek). Gradyan yalnızca zemin katmanındadır; kartlar, kenarlıklar ve vurgular tema rengiyle tonlanmıştır, neon/glow kullanılmamıştır.
- **Yılbaşı karı:** Canvas tabanlı hafif kar yağışı katmanı (Aralık–Ocak'ta varsayılan açık, Ayarlar → Görünüm'den kapatılır). `prefers-reduced-motion` ve uygulama içi hareket azaltma etkinken hiç başlamaz.
- **İzin bilgilendirme ekranı:** Kulaklık/ses çıkışı, mikrofon, bildirim ve dosyalar için sade ön bilgilendirme; "Bir daha gösterme" onay kutusu kalıcı kapatır. Tüm izinler Ayarlar → İzinler bölümünden her zaman açılıp yönetilebilir.
- **Mikrofon testi (loopback):** Test başlarken mikrofon otomatik susturulur; kendi sesin kısa gecikmeyle duyulur (kulaklık önerilir). Test bitince eski ses durumu geri yüklenir.
- **Arka plan bildirimleri (Web Push):** @etiket bildirimleri artık tarayıcı sekmesi kapalıyken de iletilir (service worker + Supabase Edge Function + `push_subscriptions` tablosu, RLS ile sahibine özel). Odaklanan sekmede çift bildirim basılmaz.
- **Android uygulaması:** Tauri v2 ile `com.vyraraofficial.vyrara` paketli APK; ikon yalnızca mobilde Rust turuncusu (`#F74C00`) zeminde siyah V amblemiyle.

### İyileştirmeler

- Ana sayfa footer'ı oturuma göre koşullu: giriş yapmış kullanıcıda Giriş/Kayıt yerine "Uygulamayı Aç" görünür; oturum çözülürken flash oluşmaz.
- Kar katmanı tıklama engeli giderildi: kar açıkken sayfadaki tüm buton ve bağlantılar sorunsuz çalışıyor.
- Kulaklık ve mikrofon testi yenilendi: tiz test tonu kaldırıldı; test artık kendi sesini kısa gecikmeli loopback ile duyurur, kanal test sırasında otomatik susturulur ve test bitince eski ses durumu geri yüklenir.
- Tema önizleme şeritleri gerçek renkleriyle görünür hâle getirildi; izin ekranındaki satırlar dar ekranda da ferah okunur.
- Android APK indirme: ana sayfaya ve Ayarlar → Android sekmesine GitHub release üzerinden doğrudan indirme bağlantısı eklendi (sistem gereksinimi Android 7.0+, önerilen RAM 2 GB ve üzeri, yaklaşık 40 MB).
- Android mimarisi anlatımı: karşılama sayfasında ve Android sekmesinde Tauri + Rust'ın neden kullanıldığı detaylandırıldı (sistem WebView ile küçük boyut ve düşük bellek, Rust çekirdeğiyle hız ve güvenlik, tek siteyle otomatik güncelleme).
- Mobil görünüm düzeltmeleri: sohbet ve DM başlıkları ile kanal çekmecesi safe-area uyumlu (durum çubuğu altına girmez); çekmece içindeki kullanıcı paneli kimlik satırı dar ekranda ikonların üst üste binmeyeceği şekilde sarıldı.
- Kar taneleri yenilendi: uzak/orta/yakın üç derinlik katmanı; daire, altı kollu yıldız ve baklava modelleri dönüş ve parlamayla düşer, performans bütçesi korundu (en fazla 90 parça).

### Güvenlik ve Gizlilik

- `/privacy-policy` rotası yayınlandı (eski `/gizlilik` adresi uyumluluk için korunur); iletişim: Furkan As — vyrara.app@gmail.com.
- Push abonelikleri yalnızca izin verilirse cihaz başına saklanır; kapanışta abonelik silinir. VAPID private anahtarı ve webhook gizli anahtarı yalnızca sunucu tarafında (Edge secret) durur.
- Tauri WebView içinde e-posta doğrulama/sıfırlama dönüş adresi üretim web adresine yönlendirilir.

## v0.2.5 - 30 Aralık 2026

### Yenilikler

- Ban penceresi adımlı akışa geçti: kategori seçimi, alt neden, süre ve sebep/onay özeti ayrı adımlarda sunulur. Her adımda geri dönülebilir, seçimler adım geçişlerinde korunur. (Bildirilen mesaj penceresi v0.2.4'teki adımlı yapısıyla aynı deseni kullanır.)
- Mobilde Roller ekranı liste-detay düzenine geçti: rol listesi tam genişlikte açılır, role dokununca düzenleme sayfası görünür; yatay taşma ve sıkışık sağ kolon giderildi.

### İyileştirmeler

- Emoji tepkileri delta-only senkrona geçti: tepki olayları yalnızca ilgili değişikliği uygular, toplu yeniden sorgu yapılmaz. 20 saniyelik periyodik tazeleme kaldırıldı; sekme odağa geldiğinde otomatik uzlaşma korunur. Realtime abonelik durumları izlenir ve hata durumunda tek seferlik yeniden bağlanma uygulanır.
- Alt kullanıcı panelinde profil ikonu ile isim/etiket arasındaki boşluk ve hizalama iyileştirildi (sunucu ve DM sayfalarında).

### Düzeltmeler

- Özel mesaj ekranında görülebilen "No API key found in request" hatası giderildi: oturum kapatma anında yapılan presence isteği, API anahtarı yoksa gönderilmez ve anahtar hem başlık hem parametre ile iletilir.
- DM sayfasında tepki/mesaj aboneliklerinin mesaj yükleme hatasında sessizce kurulmayabildiği durum düzeltildi; kanallarda tepki üzerine yapılan toplu tazeleme kaldırıldı.
- Mobil Roller ekranındaki yatay taşma düzeltildi.

### Güvenlik ve Gizlilik

- Görünen adlarda《》gibi özel karakterlerin desteklendiği netleştirildi ve kayıt ekranına bilgilendirici ipucu eklendi. Kullanıcı adları; davetler, profil bağlantıları ve mention çözümlemesiyle uyumlu kalması için küçük harf, sayı ve alt çizgi ile sınırlı tutulmaya devam eder.

## v0.2.4 - 29 Aralık 2026

### Yenilikler

- Grup DM: DM sayfasında en fazla 10 kişilik grup sohbetleri kurulabilir. Grup sahibi ad değiştirebilir, üye ekleyip çıkarabilir ve grubu silebilir; üye mesajlaşır, üye listesini görür ve ayrılır. Sahip, sarı taç simgesiyle gösterilir. Sahip ayrılırsa sahiplik kalan üyelerden birine devredilir; son üye ayrılınca grup silinir.
- Bağlı cihazlar: Ayarlar > Kullanıcı > Hesap bölümünde girilen cihazlar (tarayıcı, işletim sistemi, son giriş ve son görülme bilgisiyle) listelenir. Tek cihaz veya diğer tüm cihazlar çıkarılabilir; çıkarılan cihazın oturumu sunucuda iptal edilir ve anında çıkışa düşer.
- Özel sayfa `/modpanel`: moderatör paneli ayarlardan ayrılıp ayrı sayfaya taşındı. Genel bakış, bildirim kuyruğu, üyeler, mod ekibi, ceza geçmişi ve işlem kaydı bölümleri vardır. Ban işlemi, hedef üyenin avatarı ve ikonlu kategori seçimi içeren özel pencereyle yapılır.
- Gizlilik Politikası: herkese açık `/gizlilik` sayfası yayınlandı; kayıt ekranından ve Ayarlar > Hakkında bölümünden ulaşılabilir.
- Mesaj bildirme penceresi adımlı yapıya geçti: kategori seçimi (otomatik ileri geçiş), alt neden ve isteğe bağlı açıklama. Mobilde alttan açılan sayfa, masaüstünde ortalanmış pencere olarak görünür.

### İyileştirmeler

- Kanal listesi sağ kenarından sürüklenerek genişletilip daraltılabilir (220-420 px). Genişlik kalıcı saklanır, çift tıklama varsayılana döndürür, klavyeyle de ayarlanabilir.
- Kanal ve sunucu sıralama için dnd-kit tabanlı sürükle-bırak: öğe imleci gecikmesiz takip eder, bırakma noktası çizgiyle gösterilir, kısa tıklama sürükleme sayılmaz, dokunmatikte basılı tutularak sürükleme başlar, Esc ile iptal edilebilir, klavyeyle sıralama desteklenir. Kanallar kategori içinde ve arasında taşınabilir.
- Üst çubuktaki "CANLI" ve sürüm rozetleri kaldırıldı; sürüm bilgisi Ayarlar > Hakkında bölümünde kaldı. Ses kanalının yanındaki canlı göstergesi korundu.
- Kurallar sayfası sadeleştirildi: tekrar eden maddeler birleştirildi, kurallar bildirim ve ban kategorileriyle aynı başlıklar altında toplandı.

### Düzeltmeler

- Mobil resim önizleyici: araç çubuğu artık ekrana sabitlenir; yakınlaştırma çubuğu kaydırmaz, pinch ve çift dokunma yalnızca resim alanında çalışır.
- Site ikonu: SVG, ICO (16/32/48), apple-touch-icon (180) ve manifest ikonları (192/512, maskable) sürümlü dosya adlarıyla yayınlandı; Chrome site bilgisi panelinde logo görünür.
- Mobil sol alt taşma: gizli kenar çubuğundaki kullanıcı panelinin taşması giderildi; küçük ekranda mesaj kutusunun solunda yarım ikon ve çizgi görünmez.
- Emoji tepkileri: kanal, DM ve grup DM'de ekleme ve kaldırma gerçek zamanlı yansır; yenileme gerekmez.

### Güvenlik ve Gizlilik

- DM uçtan uca şifreleme: özel mesaj metinleri Web Crypto (ECDH P-256 + AES-KW + AES-GCM) ile cihazda şifrelenir; özel anahtar cihazdan açık halde çıkmaz ve yalnızca genel anahtar sunucuda saklanır. Eski düz metin DM'ler olduğu gibi korunur. Yeni cihaz eski şifreli mesajları okuyamaz; anahtar kaybında eski şifreli mesajlara erişilemez. Kanal mesajları ve ekler şifrelenmez. Bildirilen DM'de moderatör yalnızca bildiren kişinin paylaştığı mesaj kopyasını görür.
- Oturum iptali altyapısı: çıkarılan cihazların ve banlanan kullanıcıların oturumları veritabanında geçersiz sayılır; süresi dolmamış erişim belirteci de kabul edilmez.
- Moderatör yetkileri sunucu tarafında doğrulanır; rol verme ve alma, rol hiyerarşisine göre kısıtlanır (kimse kendini yükseltemez, eşit veya üst role işlem yapamaz).
