import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

interface PrivacySection {
  id: string
  titleKey: TranslationKey
  before?: TranslationKey[]
  items?: TranslationKey[]
  after?: TranslationKey[]
}

const SECTIONS: PrivacySection[] = [
  { id: 'genel-bakis', titleKey: 'privacyPage.s1Title', before: ['privacyPage.s1p1'] },
  {
    id: 'hangi-veriler',
    titleKey: 'privacyPage.s2Title',
    items: [
      'privacyPage.s2i1', 'privacyPage.s2i2', 'privacyPage.s2i3', 'privacyPage.s2i4',
      'privacyPage.s2i5', 'privacyPage.s2i6', 'privacyPage.s2i7',
    ],
  },
  {
    id: 'nerede-tutulur',
    titleKey: 'privacyPage.s3Title',
    items: ['privacyPage.s3i1', 'privacyPage.s3i2', 'privacyPage.s3i3', 'privacyPage.s3i4'],
  },
  {
    id: 'dm-sifreleme',
    titleKey: 'privacyPage.s4Title',
    items: [
      'privacyPage.s4i1', 'privacyPage.s4i2', 'privacyPage.s4i3', 'privacyPage.s4i4', 'privacyPage.s4i5',
    ],
  },
  {
    id: 'saklama-silme',
    titleKey: 'privacyPage.s5Title',
    items: ['privacyPage.s5i1', 'privacyPage.s5i2', 'privacyPage.s5i3', 'privacyPage.s5i4'],
  },
  {
    id: 'amaclar',
    titleKey: 'privacyPage.s6Title',
    items: [
      'privacyPage.s6i1', 'privacyPage.s6i2', 'privacyPage.s6i3', 'privacyPage.s6i4', 'privacyPage.s6i5',
    ],
    after: ['privacyPage.s6p1'],
  },
  {
    id: 'haklariniz',
    titleKey: 'privacyPage.s7Title',
    before: ['privacyPage.s7p1'],
    items: ['privacyPage.s7i1', 'privacyPage.s7i2', 'privacyPage.s7i3'],
    after: ['privacyPage.s7p2'],
  },
  {
    id: 'iletisim',
    titleKey: 'privacyPage.s8Title',
    items: ['privacyPage.s8i1', 'privacyPage.s8i2'],
    after: ['privacyPage.s8p1'],
  },
  { id: 'cocuklar', titleKey: 'privacyPage.s9Title', before: ['privacyPage.s9p1'] },
  { id: 'guncellemeler', titleKey: 'privacyPage.s10Title', before: ['privacyPage.s10p1'] },
]

export function PrivacyPage() {
  const navigate = useNavigate()
  const { t } = useI18n()
  const updatedDate = t('privacyPage.updatedDate')

  return (
    <main className="rules-page">
      <div className="rules-shell">
        <header className="rules-header">
          <div className="rules-header__brand">
            <BrandMark size={38} />
            <div>
              <span className="auth-eyebrow">{t('privacyPage.eyebrow')}</span>
              <h1>{t('privacyPage.title')}</h1>
            </div>
          </div>
          <div className="rules-header__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app'))}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
            </button>
          </div>
        </header>

        <p className="rules-lead">
          {t('privacyPage.lead').replace('{date}', updatedDate)}
        </p>

        <nav className="rules-toc" aria-label={t('privacyPage.toc')}>
          <span className="rules-toc__title">{t('privacyPage.toc')}</span>
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {t(section.titleKey)}
            </a>
          ))}
        </nav>

        {SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className="rules-group" aria-labelledby={`${section.id}-title`}>
            <h2 id={`${section.id}-title`} className="rules-group__title">
              {t(section.titleKey)}
            </h2>
            <div className="rules-card">
              {section.before?.map((key) => <p key={key}>{t(key)}</p>)}
              {section.items && (
                <ul>
                  {section.items.map((key) => (
                    <li key={key}>{t(key)}</li>
                  ))}
                </ul>
              )}
              {section.after?.map((key) => <p key={key}>{t(key)}</p>)}
            </div>
          </section>
        ))}

        <footer className="rules-footer">
          <span>
            {t('privacyPage.footer')
              .replace('{version}', VERSION_LABEL)
              .replace('{date}', updatedDate)}
          </span>
          <div className="rules-footer__links">
            <Link to="/rules">{t('common.platformRules')}</Link>
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/login">{t('common.login')}</Link>
            <Link to="/register">{t('common.register')}</Link>
            <Link to="/app">{t('landing.openApp')}</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
