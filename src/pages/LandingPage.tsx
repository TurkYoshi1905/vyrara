import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { VERSION_LABEL } from '@/version'
import '@/styles/landing.css'

const MEMBER_COUNT_KEY = 'vyrara.memberCount.v1'
const MEMBER_COUNT_TTL_MS = 5 * 60 * 1000

function useMemberCount(): number | null {
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(MEMBER_COUNT_KEY)
      if (raw) {
        const cached = JSON.parse(raw) as { count?: number; ts?: number }
        if (typeof cached.count === 'number' && cached.ts && Date.now() - cached.ts < MEMBER_COUNT_TTL_MS) {
          setCount(cached.count)
          return
        }
      }
    } catch {
      // Önbellek okunamazsa canlı sorguya düşülür.
    }
    if (!isSupabaseConfigured) return
    let active = true
    void (async () => {
      try {
        const { data, error } = await supabase.rpc('public_member_count')
        if (!active || error || typeof data !== 'number') return
        setCount(data)
        try {
          sessionStorage.setItem(MEMBER_COUNT_KEY, JSON.stringify({ count: data, ts: Date.now() }))
        } catch {
          // Özel modda önbellek yazılamaz; sorun değil.
        }
      } catch {
        // Sayaç alınamazsa satır gizlenir; kırık sayı gösterilmez.
      }
    })()
    return () => {
      active = false
    }
  }, [])
  return count
}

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
  { icon: 'fa-face-laugh', titleKey: 'landing.feat7Title', descKey: 'landing.feat7Desc' },
  { icon: 'fa-user-gear', titleKey: 'landing.feat8Title', descKey: 'landing.feat8Desc' },
  { icon: 'fa-signal', titleKey: 'landing.feat9Title', descKey: 'landing.feat9Desc' },
  { icon: 'fa-film', titleKey: 'landing.feat10Title', descKey: 'landing.feat10Desc' },
]

const FAQS: Array<{ icon: string; qKey: TranslationKey; aKey: TranslationKey }> = [
  { icon: 'fa-tag', qKey: 'landing.faq1Q', aKey: 'landing.faq1A' },
  { icon: 'fa-server', qKey: 'landing.faq2Q', aKey: 'landing.faq2A' },
  { icon: 'fa-shield-halved', qKey: 'landing.faq3Q', aKey: 'landing.faq3A' },
  { icon: 'fa-language', qKey: 'landing.faq4Q', aKey: 'landing.faq4A' },
  { icon: 'fa-mobile-screen', qKey: 'landing.faq5Q', aKey: 'landing.faq5A' },
  { icon: 'fa-arrow-trend-up', qKey: 'landing.faq6Q', aKey: 'landing.faq6A' },
]

export function LandingPage() {
  const { session, isVerified, loading } = useAuth()
  const { t, language } = useI18n()
  const memberCount = useMemberCount()
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)
  const loggedIn = Boolean(session && isVerified)
  const showAuthLinks = !loading && !loggedIn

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
            <Link to="/download">{t('download.nav')}</Link>
            <a href="#sss">{t('landing.navFaq')}</a>
            <Link to="/rules">{t('common.platformRules')}</Link>
          </nav>

          <div className="landing-nav__cta">
            {loading ? null : loggedIn ? (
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
                {loading ? null : loggedIn ? (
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
                {memberCount !== null && (
                  <span className="landing-hero__membercount">
                    <i className="fa-solid fa-user-group" aria-hidden="true" />{' '}
                    {t('landing.memberCount').replace('{count}', memberCount.toLocaleString(language))}
                  </span>
                )}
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
                      <strong style={{ color: 'var(--accent)' }}>Yoshi</strong>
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

        <section id="sss" className="landing-section">
          <div className="landing-container">
            <span className="auth-eyebrow">// {t('landing.faqEyebrow')}</span>
            <h2>{t('landing.faqTitle')}</h2>
            <p className="landing-section__lead">{t('landing.faqLead')}</p>
            <div className="landing-faq">
              {FAQS.map((item, index) => {
                const isOpen = openFaqIndex === index
                return (
                  <div
                    key={item.qKey}
                    className={`landing-faq__item${isOpen ? ' is-open' : ''}`}
                  >
                    <h3 className="landing-faq__heading">
                      <button
                        type="button"
                        id={`faq-q-${index}`}
                        className="landing-faq__button"
                        aria-expanded={isOpen}
                        aria-controls={`faq-a-${index}`}
                        onClick={() =>
                          setOpenFaqIndex((prev) => (prev === index ? null : index))
                        }
                      >
                        <span className="landing-card__icon landing-faq__icon">
                          <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                        </span>
                        <span className="landing-faq__question">{t(item.qKey)}</span>
                        <i
                          className="fa-solid fa-chevron-down landing-faq__chevron"
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      id={`faq-a-${index}`}
                      role="region"
                      aria-labelledby={`faq-q-${index}`}
                      aria-hidden={!isOpen}
                      className="landing-faq__panel"
                    >
                      <div className="landing-faq__panel-inner">
                        <p>{t(item.aKey)}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section id="download" className="landing-section">
          <div className="landing-container">
            <div className="landing-cta-band__box">
              <div>
                <h2>{t('download.title')}</h2>
                <p>{t('download.lead')}</p>
              </div>
              <Link className="btn btn--primary" to="/download">
                <i className="fa-solid fa-download" aria-hidden="true" /> {t('download.nav')}{' '}
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </Link>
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
            <Link to="/privacy-policy">{t('common.privacy')}</Link>
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/rules">{t('common.platformRules')}</Link>
            {showAuthLinks && (
              <>
                <Link to="/login">{t('common.login')}</Link>
                <Link to="/register">{t('common.register')}</Link>
              </>
            )}
            {loggedIn && <Link to="/app">{t('landing.openApp')}</Link>}
          </div>
        </div>
      </footer>
    </div>
  )
}
