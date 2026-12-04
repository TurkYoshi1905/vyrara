import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { FOUNDED_DATE, VERSION_LABEL } from '@/version'
import '@/styles/landing.css'

const AUDIENCES = [
  {
    icon: 'fa-gamepad',
    title: 'Oyun Toplulukları',
    desc: 'Klan kanalları, rol yetkileri ve düşük gecikmeli sohbetle ekibini tek yerde topla.',
  },
  {
    icon: 'fa-user-group',
    title: 'Arkadaş Grupları',
    desc: 'Gereksiz karmaşa olmadan direkt mesajlar, GIF’ler ve hızlı medya paylaşımıyla iletişimde kal.',
  },
  {
    icon: 'fa-code',
    title: 'Proje ve Yazılım Ekipleri',
    desc: 'Kategorili kanallar, sürükle-bırak düzeni ve 10 MB’a kadar dosya paylaşımıyla düzenli çalış.',
  },
  {
    icon: 'fa-tower-broadcast',
    title: 'İçerik Üreticileri',
    desc: 'Takipçilerin için özel renkli roller oluştur, duyuru kanalları aç ve topluluğunu büyüt.',
  },
] as const

const FEATURES = [
  {
    icon: 'fa-bolt',
    title: 'Gerçek Zamanlı Sohbet',
    desc: 'Yeni mesajlar, düzenlemeler ve silmeler sayfa yenilemeden tüm üyelere anında yansır.',
  },
  {
    icon: 'fa-shield-halved',
    title: 'Gelişmiş Rol Stüdyosu',
    desc: 'Özel renkli roller, 10 farklı yetki anahtarı ve üye kartlarında canlı rol rozetleri.',
  },
  {
    icon: 'fa-bell',
    title: '@Etiketleme ve Masaüstü Bildirimi',
    desc: 'Bir kanalda veya DM’de etiketlendiğinde uygulama içi ve tarayıcı bildirimiyle anında haberin olsun.',
  },
  {
    icon: 'fa-photo-film',
    title: 'GIF ve Optimize Medya',
    desc: 'Klipy destekli GIF arama, WebP sıkıştırmalı görsel yükleme ve tam ekran inceleyici.',
  },
  {
    icon: 'fa-grip-vertical',
    title: 'Esnek Kanal Düzeni',
    desc: 'Kategoriler oluştur, kanalları sürükle-bırak ile sırala ve davet linkiyle saniyeler içinde katıl.',
  },
  {
    icon: 'fa-repeat',
    title: 'Hızlı Hesap Geçişi',
    desc: 'Birden fazla Vyrara hesabını tarayıcında kaydet ve tek tıkla oturumlar arasında geçiş yap.',
  },
] as const

export function LandingPage() {
  const { session, isVerified } = useAuth()
  const loggedIn = Boolean(session && isVerified)

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-container landing-nav__inner">
          <Link to="/" className="landing-brand">
            <BrandMark size={30} />
            <span>VYRARA</span>
          </Link>

          <nav className="landing-nav__links" aria-label="Ana menü">
            <a href="#ozellikler">Özellikler</a>
            <a href="#kimler-icin">Kimler İçin?</a>
            <Link to="/rules">Platform Kuralları</Link>
          </nav>

          <div className="landing-nav__cta">
            {loggedIn ? (
              <Link className="btn btn--primary" to="/app">
                Uygulamayı Aç <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link className="btn btn--ghost" to="/login">
                  Giriş Yap
                </Link>
                <Link className="btn btn--primary" to="/register">
                  Kayıt Ol
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero__grid">
            <div className="landing-hero__copy">
              <span className="auth-eyebrow">// GERÇEK ZAMANLI TOPLULUK · {VERSION_LABEL}</span>
              <h1>Topluluğun, kanalların ve sohbetin tek merkezde.</h1>
              <p>
                Vyrara; arkadaş grupları, oyun toplulukları ve ekipler için tarayıcıda anında
                çalışan, hızlı ve sade sohbet platformudur. Kurulum gerekmez — sunucunu aç,
                arkadaşlarını davet et ve konuşmaya başla.
              </p>

              <div className="landing-hero__actions">
                {loggedIn ? (
                  <Link className="btn btn--primary" to="/app">
                    <i className="fa-solid fa-comments" aria-hidden="true" /> Vyrara’ya Geç
                  </Link>
                ) : (
                  <>
                    <Link className="btn btn--primary" to="/register">
                      <i className="fa-solid fa-user-plus" aria-hidden="true" /> Ücretsiz Hesap
                      Oluştur
                    </Link>
                    <Link className="btn btn--ghost" to="/login">
                      <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Giriş Yap
                    </Link>
                  </>
                )}
              </div>

              <div className="landing-hero__meta">
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> Tarayıcıdan anında erişim
                </span>
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> Canlı mesaj ve medya
                </span>
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> Mobil ve masaüstü uyumlu
                </span>
              </div>
            </div>

            <div className="landing-preview" aria-label="Vyrara arayüz önizlemesi">
              <div className="landing-preview__rail">
                <span className="landing-preview__dot is-brand">V</span>
                <span className="landing-preview__dot is-active">G</span>
                <span className="landing-preview__dot">T</span>
              </div>
              <div className="landing-preview__channels">
                <div className="landing-preview__server">Gece Kabini</div>
                <span className="landing-preview__cat">KANALLAR</span>
                <div className="landing-preview__ch is-active"># genel</div>
                <div className="landing-preview__ch"># duyurular</div>
                <div className="landing-preview__ch"># medya-paylasim</div>
              </div>
              <div className="landing-preview__chat">
                <div className="landing-preview__msg">
                  <span className="landing-preview__av">Y</span>
                  <div>
                    <div className="landing-preview__msg-head">
                      <strong style={{ color: '#C6FF33' }}>Yoshi</strong>
                      <span className="landing-preview__role">Yönetici</span>
                      <small>21:42:10</small>
                    </div>
                    <p>
                      <span className="landing-preview__mention">@ekip</span> yeni sürüm yayında,
                      kanala bekliyorum!
                    </p>
                  </div>
                </div>
                <div className="landing-preview__msg">
                  <span className="landing-preview__av is-alt">M</span>
                  <div>
                    <div className="landing-preview__msg-head">
                      <strong>Mert</strong>
                      <small>21:42:28</small>
                    </div>
                    <p>Hemen geldim, yeni GIF ve resim önizleyici çok akıcı olmuş.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="kimler-icin" className="landing-section">
          <div className="landing-container">
            <span className="auth-eyebrow">// HEDEF KİTLE</span>
            <h2>Kimler için tasarlandı?</h2>
            <p className="landing-section__lead">
              Ağır uygulamalara gerek kalmadan düzenli iletişim kurmak isteyen herkes için.
            </p>
            <div className="landing-grid landing-grid--4">
              {AUDIENCES.map((item) => (
                <article key={item.title} className="landing-card">
                  <span className="landing-card__icon">
                    <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="ozellikler" className="landing-section landing-section--alt">
          <div className="landing-container">
            <span className="auth-eyebrow">// ÖZELLİKLER</span>
            <h2>İhtiyacın olan her şey tek pencerede.</h2>
            <p className="landing-section__lead">
              Sade arayüz, canlı senkronizasyon ve güçlü sunucu yönetimi bir arada.
            </p>
            <div className="landing-grid landing-grid--3">
              {FEATURES.map((item) => (
                <article key={item.title} className="landing-card">
                  <span className="landing-card__icon">
                    <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-cta-band">
          <div className="landing-container landing-cta-band__box">
            <div>
              <h2>Kendi topluluğunu dakikalar içinde kur.</h2>
              <p>Ücretsiz hesabını oluştur, sunucunu aç ve davet linkini paylaş.</p>
            </div>
            <Link className="btn btn--primary" to={loggedIn ? '/app' : '/register'}>
              {loggedIn ? 'Uygulamayı Aç' : 'Hemen Başla'}{' '}
              <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <div className="landing-footer__brand">
            <BrandMark size={24} />
            <span>
              Vyrara · <strong>{VERSION_LABEL}</strong> · Kuruluş: {FOUNDED_DATE} · Where the energy
              gathers.
            </span>
          </div>
          <div className="landing-footer__links">
            <Link to="/changelog">Sürüm Geçmişi</Link>
            <Link to="/rules">Platform Kuralları</Link>
            <Link to="/login">Giriş Yap</Link>
            <Link to="/register">Kayıt Ol</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
