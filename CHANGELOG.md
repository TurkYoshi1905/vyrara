# Değişiklik Günlüğü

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
