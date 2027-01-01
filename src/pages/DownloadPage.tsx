import { Link } from 'react-router-dom'
import { AndroidDownload } from '@/components/AndroidDownload'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import { VERSION_LABEL, WINDOWS_X64_URL, WINDOWS_X86_URL } from '@/version'
import '@/styles/landing.css'
import '@/styles/android-download.css'

export function DownloadPage() {
  const { t } = useI18n()
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-container landing-nav__inner">
          <Link to="/" className="landing-brand">
            <BrandMark size={30} />
            <span>VYRARA</span>
          </Link>
          <nav className="landing-nav__links" aria-label={t('download.nav')}>
            <Link to="/rules">{t('common.platformRules')}</Link>
            <Link to="/privacy-policy">{t('common.privacy')}</Link>
            <Link to="/changelog">{t('common.changelog')}</Link>
          </nav>
          <div className="landing-nav__cta">
            <Link className="btn btn--primary" to="/app">
              {t('landing.openApp')} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-section">
          <div className="landing-container">
            <span className="auth-eyebrow">// {t('download.nav')}</span>
            <h1>{t('download.title')}</h1>
            <p className="landing-lead">{t('download.lead')}</p>
            <p>
              {t('download.version')}: <strong>{VERSION_LABEL}</strong>
            </p>
          </div>
        </section>

        <section className="landing-section" aria-label={t('android.title')}>
          <div className="landing-container">
            <AndroidDownload />
          </div>
        </section>

        <section className="landing-section" aria-label={t('download.windowsTitle')}>
          <div className="landing-container">
            <div className="android-download is-compact">
              <div className="android-download__head">
                <span className="android-download__icon" aria-hidden="true">
                  <i className="fa-brands fa-windows" />
                </span>
                <div className="android-download__intro">
                  <h2 className="android-download__title">{t('download.windowsTitle')}</h2>
                  <p className="android-download__lead">{t('download.windowsDesc')}</p>
                </div>
              </div>
              <dl className="android-download__reqs">
                <div className="android-download__req">
                  <dt>{t('download.reqSystem')}</dt>
                  <dd>{t('download.reqSystemValue')}</dd>
                </div>
                <div className="android-download__req">
                  <dt>{t('download.version')}</dt>
                  <dd>{VERSION_LABEL}</dd>
                </div>
              </dl>
              <div className="android-download__actions">
                <a className="btn btn--primary android-download__btn" href={WINDOWS_X64_URL} download>
                  <i className="fa-solid fa-download" aria-hidden="true" /> {t('download.windowsX64')}
                </a>
                <a className="btn btn--ghost android-download__btn" href={WINDOWS_X86_URL} download>
                  <i className="fa-solid fa-download" aria-hidden="true" /> {t('download.windowsX86')}
                </a>
              </div>
              <p className="android-download__note">{t('download.note')}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <div className="landing-footer__brand">
            <BrandMark size={24} />
            <span>
              Vyrara · <strong>{VERSION_LABEL}</strong>
            </span>
          </div>
          <div className="landing-footer__links">
            <Link to="/privacy-policy">{t('common.privacy')}</Link>
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/rules">{t('common.platformRules')}</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
