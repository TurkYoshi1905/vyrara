import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { VERSION_LABEL } from '@/version'
import '@/styles/landing.css'

const AUDIENCES: Array<{ icon: string; titleKey: TranslationKey; descKey: TranslationKey }> = [
  { icon: 'fa-gamepad', titleKey: 'landing.aud1Title', descKey: 'landing.aud1Desc' },
  { icon: 'fa-user-group', titleKey: 'landing.aud2Title', descKey: 'landing.aud2Desc' },
  { icon: 'fa-code', titleKey: 'landing.aud3Title', descKey: 'landing.aud3Desc' },
  { icon: 'fa-tower-broadcast', titleKey: 'landing.aud4Title', descKey: 'landing.aud4Desc' },
]

const FEATURES: Array<{ icon: string; titleKey: TranslationKey; descKey: TranslationKey }> = [
  { icon: 'fa-bolt', titleKey: 'landing.feat1Title', descKey: 'landing.feat1Desc' },
  { icon: 'fa-shield-halved', titleKey: 'landing.feat2Title', descKey: 'landing.feat2Desc' },
  { icon: 'fa-bell', titleKey: 'landing.feat3Title', descKey: 'landing.feat3Desc' },
  { icon: 'fa-photo-film', titleKey: 'landing.feat4Title', descKey: 'landing.feat4Desc' },
  { icon: 'fa-grip-vertical', titleKey: 'landing.feat5Title', descKey: 'landing.feat5Desc' },
  { icon: 'fa-repeat', titleKey: 'landing.feat6Title', descKey: 'landing.feat6Desc' },
]

export function LandingPage() {
  const { session, isVerified } = useAuth()
  const { t } = useI18n()
  const loggedIn = Boolean(session && isVerified)

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-container landing-nav__inner">
          <Link to="/" className="landing-brand">
            <BrandMark size={30} />
            <span>VYRARA</span>
          </Link>

          <nav className="landing-nav__links" aria-label={t('landing.navAria')}>
            <a href="#ozellikler">{t('landing.navFeatures')}</a>
            <a href="#kimler-icin">{t('landing.navWho')}</a>
            <Link to="/rules">{t('common.platformRules')}</Link>
          </nav>

          <div className="landing-nav__cta">
            {loggedIn ? (
              <Link className="btn btn--primary" to="/app">
                {t('landing.openApp')} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link className="btn btn--ghost" to="/login">
                  {t('common.login')}
                </Link>
                <Link className="btn btn--primary" to="/register">
                  {t('common.register')}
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
              <span className="auth-eyebrow">
                // {t('landing.eyebrow').replace('{version}', VERSION_LABEL)}
              </span>
              <h1>{t('landing.heroTitle')}</h1>
              <p>{t('landing.heroLead')}</p>

              <div className="landing-hero__actions">
                {loggedIn ? (
                  <Link className="btn btn--primary" to="/app">
                    <i className="fa-solid fa-comments" aria-hidden="true" /> {t('landing.goVyrara')}
                  </Link>
                ) : (
                  <>
                    <Link className="btn btn--primary" to="/register">
                      <i className="fa-solid fa-user-plus" aria-hidden="true" />{' '}
                      {t('landing.createFreeAccount')}
                    </Link>
                    <Link className="btn btn--ghost" to="/login">
                      <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{' '}
                      {t('common.login')}
                    </Link>
                  </>
                )}
              </div>

              <div className="landing-hero__meta">
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> {t('landing.metaBrowser')}
                </span>
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> {t('landing.metaLive')}
                </span>
                <span>
                  <i className="fa-solid fa-check" aria-hidden="true" /> {t('landing.metaMobile')}
                </span>
              </div>
            </div>

            <div className="landing-preview" aria-label={t('landing.previewAria')}>
              <div className="landing-preview__rail">
                <span className="landing-preview__dot is-brand">V</span>
                <span className="landing-preview__dot is-active">G</span>
                <span className="landing-preview__dot">T</span>
              </div>
              <div className="landing-preview__channels">
                <div className="landing-preview__server">{t('landing.previewServer')}</div>
                <span className="landing-preview__cat">{t('chat.channelsTitle').toUpperCase()}</span>
                <div className="landing-preview__ch is-active">{t('landing.previewChGeneral')}</div>
                <div className="landing-preview__ch">{t('landing.previewChAnnouncements')}</div>
                <div className="landing-preview__ch">{t('landing.previewChMedia')}</div>
              </div>
              <div className="landing-preview__chat">
                <div className="landing-preview__msg">
                  <span className="landing-preview__av">Y</span>
                  <div>
                    <div className="landing-preview__msg-head">
                      <strong style={{ color: '#C6FF33' }}>Yoshi</strong>
                      <span className="landing-preview__role">{t('serverCfg.permAdministrator')}</span>
                      <small>21:42:10</small>
                    </div>
                    <p>
                      <span className="landing-preview__mention">@ekip</span>{' '}
                      {t('landing.previewMsg1Suffix')}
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
                    <p>{t('landing.previewMsg2')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section landing-newband">
          <div className="landing-container">
            <span className="auth-eyebrow">// {t('landing.newBandEyebrow')}</span>
            <h2>{t('landing.newBandTitle')}</h2>
            <p className="landing-section__lead">{t('landing.newBandLead')}</p>
            <div className="landing-grid landing-grid--3">
              <article className="landing-card">
                <span className="landing-card__icon">
                  <i className="fa-solid fa-flag" aria-hidden="true" />
                </span>
                <p>{t('landing.newBandPoint1')}</p>
              </article>
              <article className="landing-card">
                <span className="landing-card__icon">
                  <i className="fa-solid fa-shield-halved" aria-hidden="true" />
                </span>
                <p>{t('landing.newBandPoint2')}</p>
              </article>
              <article className="landing-card">
                <span className="landing-card__icon">
                  <i className="fa-solid fa-language" aria-hidden="true" />
                </span>
                <p>{t('landing.newBandPoint3')}</p>
              </article>
            </div>
          </div>
        </section>

        <section id="kimler-icin" className="landing-section">
          <div className="landing-container">
            <span className="auth-eyebrow">// {t('landing.audiencesEyebrow')}</span>
            <h2>{t('landing.audiencesTitle')}</h2>
            <p className="landing-section__lead">{t('landing.audiencesLead')}</p>
            <div className="landing-grid landing-grid--4">
              {AUDIENCES.map((item) => (
                <article key={item.titleKey} className="landing-card">
                  <span className="landing-card__icon">
                    <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3>{t(item.titleKey)}</h3>
                  <p>{t(item.descKey)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="ozellikler" className="landing-section landing-section--alt">
          <div className="landing-container">
            <span className="auth-eyebrow">// {t('landing.featuresEyebrow')}</span>
            <h2>{t('landing.featuresTitle')}</h2>
            <p className="landing-section__lead">{t('landing.featuresLead')}</p>
            <div className="landing-grid landing-grid--3">
              {FEATURES.map((item) => (
                <article key={item.titleKey} className="landing-card">
                  <span className="landing-card__icon">
                    <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3>{t(item.titleKey)}</h3>
                  <p>{t(item.descKey)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-cta-band">
          <div className="landing-container landing-cta-band__box">
            <div>
              <h2>{t('landing.ctaTitle')}</h2>
              <p>{t('landing.ctaLead')}</p>
            </div>
            <Link className="btn btn--primary" to={loggedIn ? '/app' : '/register'}>
              {loggedIn ? t('landing.openApp') : t('landing.getStarted')}{' '}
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
              Vyrara · <strong>{VERSION_LABEL}</strong> · {t('common.founded')}:{' '}
              {t('common.foundedDate')} · {t('app.tagline')}
            </span>
          </div>
          <div className="landing-footer__links">
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/rules">{t('common.platformRules')}</Link>
            <Link to="/login">{t('common.login')}</Link>
            <Link to="/register">{t('common.register')}</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
