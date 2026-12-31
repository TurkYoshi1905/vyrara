import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

const SECTIONS: Array<{ id: string; title: string }> = [
  { id: 'genel-bakis', title: 'Genel bakış' },
  { id: 'hangi-veriler', title: 'Hangi veriler işlenir?' },
  { id: 'nerede-tutulur', title: 'Veriler nerede tutulur?' },
  { id: 'dm-sifreleme', title: 'Direkt mesajların şifrelenmesi' },
  { id: 'saklama-silme', title: 'Saklama ve silme' },
  { id: 'amaclar', title: 'Verilerin kullanım amaçları' },
  { id: 'haklariniz', title: 'Hakların' },
  { id: 'iletisim', title: 'İletişim' },
  { id: 'cocuklar', title: 'Çocuklar ve yaş şartı' },
  { id: 'guncellemeler', title: 'Bu metnin güncellenmesi' },
]

export function PrivacyPage() {
  const navigate = useNavigate()

  return (
    <main className="rules-page">
      <div className="rules-shell">
        <header className="rules-header">
          <div className="rules-header__brand">
            <BrandMark size={38} />
            <div>
              <span className="auth-eyebrow">// VYRARA · GİZLİLİK</span>
              <h1>Gizlilik Politikası</h1>
            </div>
          </div>
          <div className="rules-header__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app'))}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Geri
            </button>
          </div>
        </header>

        <p className="rules-lead">
          Bu sayfa, Vyrara’yı kullanırken hangi bilgilerin işlendiğini, bunların nerede
          tutulduğunu ve haklarını sade bir dille açıklar. Son güncelleme: 31 Aralık 2026.
        </p>

        <nav className="rules-toc" aria-label="İçindekiler">
          <span className="rules-toc__title">İçindekiler</span>
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.title}
            </a>
          ))}
        </nav>

        <section id="genel-bakis" className="rules-group" aria-labelledby="genel-bakis-title">
          <h2 id="genel-bakis-title" className="rules-group__title">Genel bakış</h2>
          <div className="rules-card">
            <p>
              Vyrara; sunucu, kanal ve direkt mesaj (DM) sohbetleri sunan gerçek zamanlı bir
              web platformudur. Platformu kullanmak için hesap oluşturman gerekir. Bu metin,
              hesabın ve sohbetlerin çalışması için gerekli olan veri işlemeyi anlatır;
              burada yazmayan bir veri işleme yapılmaz.
            </p>
          </div>
        </section>

        <section id="hangi-veriler" className="rules-group" aria-labelledby="hangi-veriler-title">
          <h2 id="hangi-veriler-title" className="rules-group__title">Hangi veriler işlenir?</h2>
          <div className="rules-card">
            <ul>
              <li>
                <strong>Hesap bilgilerin:</strong> e-posta adresin, kullanıcı adın, görünen
                adın ve profil bilgilerin (hakkında yazısı, avatar ve kapak görseli).
                Parolan, Supabase Auth tarafından işlenir; sohbet veritabanında düz metin
                olarak tutulmaz.
              </li>
              <li>
                <strong>Sohbet içeriklerin:</strong> üyesi olduğun sunuculardaki kanal
                mesajların, DM mesajların (aşağıdaki şifreleme bölümüne bak), paylaştığın
                görsel ve dosyalar, tepkilerin, arkadaş listen ve bildirimlerin.
              </li>
              <li>
                <strong>Bağlı cihaz kayıtların:</strong> Her girişinde, bu tarayıcının
                cihaz kaydı tutulur: tarayıcı adı, işletim sistemi, cihaz türü (masaüstü,
                mobil veya tablet), son giriş ve son görülme zamanı. Bu kayıtlar
                Ayarlar’daki “Bağlı cihazlar” bölümünden görüntülenebilir ve cihazlar
                buradan iptal edilebilir.
              </li>
              <li>
                <strong>Bildirim aboneliklerin:</strong> Bildirim izni verirsen, cihazının bildirim
                uç noktası ve ilgili anahtarlar yalnızca sana bildirim iletmek için tutulur.
                İzni Ayarlar → İzinler bölümünden kapattığında aboneliğin kaldırılır.
              </li>
              <li>
                <strong>Mikrofon ve ses:</strong> Mikrofon yalnızca ses testini başlattığında veya
                ses kanalına katıldığında kullanılır; sesin kaydedilmez ve sunucuya üçüncü kişilerce
                dinlenmek üzere gönderilmez.
              </li>
              <li>
                <strong>Moderasyon kayıtları:</strong> Bildirdiğin mesajlar ve bildirimi
                alan moderatörün incelemesi için tutulan rapor kayıtları ile ceza geçmişi.
              </li>
              <li>
                <strong>Cihazında tutulan kayıtlar:</strong> Tarayıcının yerel depolamasında;
                cihaz kimliğin, dil ve görünüm tercihlerin (tema, yoğunluk, yazı boyutu),
                ses ve saat tercihlerinin, son açtığın sunucu ve kanalın, favori
                GIF’lerinin ve benzeri küçük tercihler saklanır. Bunlar yalnızca bu
                cihazda ve tarayıcıda tutulur; tarayıcı ayarlarından silebilirsin.
              </li>
            </ul>
          </div>
        </section>

        <section id="nerede-tutulur" className="rules-group" aria-labelledby="nerede-tutulur-title">
          <h2 id="nerede-tutulur-title" className="rules-group__title">Veriler nerede tutulur?</h2>
          <div className="rules-card">
            <ul>
              <li>
                <strong>Supabase:</strong> Hesap doğrulama (Auth), veritabanı (PostgreSQL),
                canlı mesaj iletimi (Realtime) ve dosya depolama (Storage) hizmetleri
                Supabase üzerinde çalışır. Mesajların, profil bilgilerin ve yüklediğin
                dosyalar bu hizmetlerde barındırılır.
              </li>
              <li>
                <strong>Vercel:</strong> Sitenin arayüzü Vercel üzerinde barındırılır ve
                ziyaretçilere Vercel üzerinden sunulur.
              </li>
              <li>
                <strong>Klipy:</strong> GIF seçicide arama yaptığında arama terimin,
                GIF’leri getirmek için Klipy hizmetine gönderilir; gösterilen GIF’ler de
                Klipy’den gelir. Klipy’ye yalnızca arama terimin iletilir.
              </li>
              <li>
                <strong>Yazı ve sembol dosyaları (CDN):</strong> Sayfa yüklenirken Google
                Fonts ve Font Awesome (cdnjs) adreslerinden yazı ve simge dosyaları
                indirilir. Tarayıcın bu indirmeleri yaparken kendi bağlantı bilgisi bu
                hizmetlere de ulaşır.
              </li>
            </ul>
          </div>
        </section>

        <section id="dm-sifreleme" className="rules-group" aria-labelledby="dm-sifreleme-title">
          <h2 id="dm-sifreleme-title" className="rules-group__title">Direkt mesajların şifrelenmesi</h2>
          <div className="rules-card">
            <ul>
              <li>
                Yeni istemciyle gönderilen DM metinleri, cihazında şifrelenir ve özel
                anahtarın cihazından çıkmaz. Bu yüzden DM metinleri sunucuda açık metin
                olarak tutulmaz; proje sahibi dahil kimse bu metinleri sunucudan okuyamaz.
              </li>
              <li>
                Yeni bir cihazda giriş yaptığında eski DM’leri okuyamazsın; anahtarını
                kaybedersen eski DM’lerin de okunamaz hâle gelir.
              </li>
              <li>
                Kanal mesajları ve sohbete eklediğin dosyalar şifreli değildir.
              </li>
              <li>
                Mesajın içeriği dışında kalan üst veriler — kim kiminle konuştu, mesaj ne
                zaman yazıldı — ile bildirim ve tepki kayıtları sunucuda tutulur.
              </li>
              <li>
                Bir DM mesajını bildirirsen, moderatör yalnızca senin bildirirken
                gönderdiğin mesaj kopyasını görür; mesajın tamamına sunucudan erişilemez.
              </li>
            </ul>
          </div>
        </section>

        <section id="saklama-silme" className="rules-group" aria-labelledby="saklama-silme-title">
          <h2 id="saklama-silme-title" className="rules-group__title">Saklama ve silme</h2>
          <div className="rules-card">
            <ul>
              <li>
                Hesabını Ayarlar bölümünden kalıcı olarak silebilirsin. Onayladığında
                profilin, avatarın, mesajların, arkadaş listen, bildirimlerin, sahibi
                olduğun sunucular ve üyeliklerin kalıcı olarak silinir. Bu işlem geri
                alınamaz.
              </li>
              <li>
                Sahibi olduğun bir sunucuyu veya kanalı kaldırdığında, ona ait içerik de
                birlikte silinir.
              </li>
              <li>
                Çıkış yaptığında oturumun kapanır; ancak cihaz kaydın silinmez, yalnızca
                son görülme bilgisi güncellenmez duruma gelir. Cihaz kaydını ve oturumunu
                “Bağlı cihazlar” bölümünden iptal edebilirsin; iptal edilen cihazda oturum
                geçersizleşir.
              </li>
              <li>
                Cihazındaki yerel kayıtlar (tercihler, cihaz kimliği vb.) tarayıcı
                verilerini temizlediğinde silinir.
              </li>
            </ul>
          </div>
        </section>

        <section id="amaclar" className="rules-group" aria-labelledby="amaclar-title">
          <h2 id="amaclar-title" className="rules-group__title">Verilerin kullanım amaçları</h2>
          <div className="rules-card">
            <ul>
              <li>Hesabını oluşturmak, oturumunu açık tutmak ve kimliğini doğrulamak için,</li>
              <li>Mesajlarını ve dosyalarını iletmek, canlı sohbeti çalıştırmak için,</li>
              <li>Cihazlarını tanımak ve oturum güvenliğini sağlamak için,</li>
              <li>Şikâyet ve bildirimleri incelemek, kuralları uygulamak ve platform güvenliğini korumak için,</li>
              <li>Tercihlerini (dil, tema, cihaz ayarları) hatırlamak için kullanılır.</li>
            </ul>
            <p>
              Verilerin, bu amaçlar dışında kullanılmaz. Bildirimlerin üçüncü kişilerle
              paylaşılmaz.
            </p>
          </div>
        </section>

        <section id="haklariniz" className="rules-group" aria-labelledby="haklariniz-title">
          <h2 id="haklariniz-title" className="rules-group__title">Hakların</h2>
          <div className="rules-card">
            <p>
              Kişisel verilerin korunmasına ilişkin mevzuat (6698 sayılı Kanun – KVKK)
              kapsamında verilerine erişme, düzeltme ve silinmesini isteme hakların vardır.
              Bu haklarını uygulamada doğrudan kullanabilirsin:
            </p>
            <ul>
              <li>Profil bilgilerini Ayarlar bölümünden kendin görüntüleyip düzeltebilirsin.</li>
              <li>Hesabını ve ilişkili verilerini Ayarlar bölümünden kalıcı olarak silebilirsin.</li>
              <li>Bağlı cihazlarını ve oturumlarını “Bağlı cihazlar” bölümünden görüntüleyip iptal edebilirsin.</li>
            </ul>
            <p>
              Bu metinde belirtilenler dışında kalan taleplerin için aşağıdaki iletişim
              bölümünden bize yazabilirsin.
            </p>
          </div>
        </section>

        <section id="iletisim" className="rules-group" aria-labelledby="iletisim-title">
          <h2 id="iletisim-title" className="rules-group__title">İletişim</h2>
          <div className="rules-card">
            <ul>
              <li>
                <strong>Ad Soyad:</strong> Furkan As
              </li>
              <li>
                <strong>E-posta:</strong>{' '}
                <a href="mailto:vyrara.app@gmail.com">vyrara.app@gmail.com</a>
              </li>
            </ul>
            <p>
              Gizlilikle ilgili soru ve taleplerini bu adresten iletebilirsin. Uygulamaya izin
              verdiğin bildirim ve mikrofon erişimlerini Ayarlar → İzinler bölümünden her zaman
              yönetebilirsin.
            </p>
          </div>
        </section>

        <section id="cocuklar" className="rules-group" aria-labelledby="cocuklar-title">
          <h2 id="cocuklar-title" className="rules-group__title">Çocuklar ve yaş şartı</h2>
          <div className="rules-card">
            <p>
              Vyrara’yı kullanmak için en az 13 yaşında olman gerekir. 13 yaşından küçük
              kullanıcıların hesapları tespit edildiğinde kapatılır. Reşit olmayanlara
              yönelik zararlı, cinsel veya istismar içeren hiçbir içerik kabul edilmez; bu
              tür içerikler derhal kaldırılır ve hesap engellenir.
            </p>
          </div>
        </section>

        <section id="guncellemeler" className="rules-group" aria-labelledby="guncellemeler-title">
          <h2 id="guncellemeler-title" className="rules-group__title">Bu metnin güncellenmesi</h2>
          <div className="rules-card">
            <p>
              Bu gizlilik açıklaması gerektiğinde güncellenebilir. Önemli değişiklikler
              kullanıcılara bildirilir; platformu kullanmaya devam etmek güncel metni
              kabul etmek anlamına gelir.
            </p>
          </div>
        </section>

        <footer className="rules-footer">
          <span>
            Vyrara Gizlilik Politikası · {VERSION_LABEL} · Son güncelleme: 31 Aralık 2026
          </span>
          <div className="rules-footer__links">
            <Link to="/rules">Platform Kuralları</Link>
            <Link to="/changelog">Sürüm Geçmişi</Link>
            <Link to="/login">Giriş Yap</Link>
            <Link to="/register">Kayıt Ol</Link>
            <Link to="/app">Uygulamaya Git</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
