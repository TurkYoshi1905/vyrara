export interface UpdateNote {
  version: string
  date: string
  phase: string
  title: string
  notes: string[]
}

/** Yeni sürünün kaydı buraya eklenir; en yeni kayıt her zaman ilk sırada. */
export const UPDATE_NOTES: UpdateNote[] = [
  {
    version: 'b0.0.7',
    date: '2026-12-01',
    phase: 'beta',
    title: 'Doğrulama kapısı',
    notes: [
      'Kayıt sonrası e-posta doğrulaması zorunlu akışa geçti; beta tester bekleme sayfası kaldırıldı.',
      'Doğrulanmamış giriş “E-postanı doğrula” ekranına yönleniyor; link sonrası oturum otomatik kurulup uygulamaya geçiliyor.',
      'Şifremi Unuttum ve şifre sıfırlama akışı eklendi.',
      'Doğrulama ve şifre sıfırlama e-postaları Supabase Auth üzerinden otomatik gönderiliyor.',
      'Sunucular sol rayda üst sıraya alındı.',
      'Mesaj zamanı GG.AA.YYYY HH:mm:ss formatına geçti.',
      'Mesajlar şeffaf zeminde; ilham alınan sıkı gruplama ve hover dili uygulandı.',
      'Üye listesi şeffaf satırlara kavuştu; beyaz kutu kaldırıldı.',
      'Bağlantılar mavi renkte ve önizleme kartıyla gösteriliyor.',
      'QA: doğrulama → callback → uygulama ve şifre sıfırlama senaryoları kayda geçti.',
    ],
  },
  {
    version: 'b0.0.6',
    date: '2026-11-30',
    phase: 'beta',
    title: 'Aşinalık ve kalıcılık',
    notes: [
      'Üye listesi dört duruma göre gruplanıyor: ÇEVRİMİÇİ / BOŞTA / RAHATSIZ ETME / GÖRÜNMEZ.',
      'Kullanıcı paneli iki satırlık düzene kavuştu; durum rozeti avatarın dışına taşındı.',
      'Mesaj listesi ve arka plan yeniden düzenlendi: hover, mesaj gruplama ve kendi mesajı vurgusu.',
      'DM sayfası arayüzü cilalandı; sohbet ve arkadaş ekleme akışı tekerde kaldı.',
      'Banner ve avatar yüklemeleri 17:6 / 1:1 merkez kırpmayla WebP olarak kaydediliyor; profilimize doğru yansıyor.',
      'Kritik düzeltme: sekme arka planda iken yenilenme/işaretleme sorununun kök nedeni giderildi (preferences bootstrap, kararlı i18n snapshot, hydrate guard).',
      'Ayarlar form state’inin gereksiz sıfırlanması düzeltildi.',
      'TR/EN ve Siyah/Beyaz tercihleri tek kaynaktan okunuyor; sayfa yenilenince korunuyor.',
      'QA: dört durum grubu ve sekme arka plan senaryosu ölçüldü.',
    ],
  },
  {
    version: 'b0.0.5',
    date: '2026-11-29',
    phase: 'beta',
    title: 'Kendi alanın, kendi ritmin',
    notes: [
      'İlham alınan kullanıcı paneli ve üye listesi eklendi; üyeler kullanıcı adına göre aranabiliyor.',
      'Kanal panelindeki gereksiz üst boşluk kaldırıldı; mesajlar panelin tepesine oturuyor.',
      'Vyrara logosuna tıklamak artık DM sayfasını açıyor: sohbet ve arkadaş ekleme aynı yerde.',
      'Bilgisayardan avatar ve banner yükleme devrede; dosyalar Supabase Storage avatars bucket’ında tutuluyor.',
      'Realtime tarafı sadeleştirildi: periyodik polling kaldırıldı, veri yalnızca gerektiğinde isteniyor.',
      'Siyah/Beyaz tema seçeneği eklendi; tercih tarayıcıda saklanıyor.',
      'Türkçe ve İngilizce dil desteği, renkli bayraklı seçiciyle geldi; dil yerel olarak hatırlanıyor.',
      'Mesaj listesi sıkı gruplamayla okunabilir hale geldi; hover davranışı sadeleşti.',
      'Üye listesinden kullanıcıya tıklayınca gelişmiş profil modalı açılıyor.',
    ],
  },
  {
    version: 'b0.0.4',
    date: '2026-11-29',
    phase: 'beta',
    title: 'Kategoriler ve temizlik',
    notes: [
      'İlham alınan kategori sistemi eklendi; kanallar kategori altında gruplanıyor.',
      'Kategori başlığındaki + ile doğrudan o kategoriye kanal açılabiliyor.',
      'Yeni kanal/kategori modalı: yazılı/sesli tür seçimi ve kategori ataması.',
      'Sunucu ayarlarında kategori düzenleme ve silme eklendi.',
      'Sunucu silme: adını yazarak onaylayan güvenli bir modal eklendi.',
      'channel_categories tablosu ve kanal.category_id alanı RLS ile korunuyor.',
      'Sunucu silindiğinde kanallar, mesajlar, üyelikler ve davetler cascade ile temizlenir.',
    ],
  },
  {
    version: 'b0.0.3',
    date: '2026-11-28',
    phase: 'beta',
    title: 'Sunucu, profil ve çevre',
    notes: [
      'F5 sonrası bekleme ekranına gereksiz sıçrama giderildi; oturum ve profil birlikte çözülüyor.',
      'Yeni sunucular artık bir yazılı (genel) ve bir sesli (genel-ses) kanal ile açılıyor.',
      'Sunucu ayarları modalı eklendi: ad, açıklama, ikon, kanal CRUD, üye rolleri.',
      'Gelişmiş profil modalı eklendi: görünen ad, bio, avatar/banner ve canlı önizleme.',
      'Kanıtlanmış RLS yetkileri: sunucu ve üye güncelleme, kanal yazma izinleri.',
      'Sunucu ikonları yuvarlak; sunucu adı dropdown menüsü açıyor.',
      'Üye Davet Et: 10 haneli kod üretilir, davet linki panoya kopyalanır.',
      'Davet sayfası, giriş sonrası davete dönüş ve sunucuya katılım akışı hazır.',
      'Arkadaşlar ve direkt mesajlar: kullanıcı adıyla istek, kabul/red, DM sohbeti.',
      'Son kanal/sunucu tercihi tarayıcıda saklanır; kaldığın yerden açılır.',
    ],
  },
  {
    version: 'b0.0.2',
    date: '2026-11-28',
    phase: 'beta',
    title: 'Canlı sohbet',
    notes: [
      'Örnek sunucular ve sahte veriler kaldırıldı; çalışma alanı yalnızca Supabase’den okunuyor.',
      'Gerçek sunucu ve kanal navigasyonu, sunucu oluşturma akışı tamamlandı.',
      'Üye listesi, mobil çekmece menü ve alt gezinme eklendi.',
      'Ayarlar tam ekran değil; arka planı blurlanan, geniş boyutta bir modal olarak açılıyor.',
      'Supabase Realtime ile canlı mesaj akışı ve mesaj gönderme devrede.',
      'Emoji seçici, Enter ile gönderim ve 4000 karakter sınırı eklendi.',
      'Durum güncelleme, yoğunluk ve hareket tercihleri tarayıcıda saklanıyor.',
      'Ayarlardan GitHub bağlantısı kaldırıldı; sürüm b0.0.2 olarak sabitlendi.',
    ],
  },
  {
    version: 'b0.0.1',
    date: '2026-11-28',
    phase: 'beta',
    title: 'İlk kıvılcım',
    notes: [
      'Vite + React 19 + TypeScript iskeleti kuruldu.',
      'Koyu zemin, elektrik mavisi ve asit yeşili tasarım token sistemi oluşturuldu.',
      'Font Awesome ikonları CDN üzerinden bağlandı.',
      'Supabase kimlik doğrulama altyapısı hazırlandı.',
      'Dört alanlı kayıt akışı (görünen ad, kullanıcı adı, e-posta, şifre) eklendi.',
      'Tester onayı bekleyen kullanıcılar için bekleme sayfası yayına alındı.',
      'Vercel SPA yönlendirmesi: doğrudan rota açılışlarında 404 yok.',
      'Sürüm ve güncelleme notu dosyaları eklendi.',
    ],
  },
  // TODO: bir sonraki sürüm buraya eklenir — en yeni kayıt üstte tutulur.
]
