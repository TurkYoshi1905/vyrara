import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { markRulesVisited, RULES_VERSION } from '@/lib/rules'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

interface RuleGroup {
  id: string
  titleKey: TranslationKey
  rules: number[]
}

const RULE_GROUPS: RuleGroup[] = [
  { id: 'spam', titleKey: 'rulesPage.h1Title', rules: [1, 2, 3] },
  { id: 'taciz-zorbalik', titleKey: 'rulesPage.h2Title', rules: [4, 5, 6] },
  { id: 'nefret-ayrimcilik', titleKey: 'rulesPage.h3Title', rules: [7, 8] },
  { id: 'siddet-tehlike', titleKey: 'rulesPage.h4Title', rules: [9, 10, 11] },
  { id: 'cinsel-uygunsuz', titleKey: 'rulesPage.h5Title', rules: [12, 13] },
  { id: 'dolandiricilik-kisisel-veri', titleKey: 'rulesPage.h6Title', rules: [14, 15, 16, 17] },
  {
    id: 'genel-kurallar',
    titleKey: 'rulesPage.h7Title',
    rules: [18, 19, 20, 21, 22, 23, 24, 25, 26],
  },
]

export function RulesPage() {
  const { t } = useI18n()
  const navigate = useNavigate()

  useEffect(() => {
    markRulesVisited()
  }, [])

  return (
    <main className="rules-page">
      <div className="rules-shell">
        <header className="rules-header">
          <div className="rules-header__brand">
            <BrandMark size={38} />
            <div>
              <span className="auth-eyebrow">// {t('rulesPage.eyebrow')}</span>
              <h1>{t('rulesPage.title')}</h1>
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

        <p className="rules-lead">{t('rulesPage.lead')}</p>
        <p className="rules-lead">{t('rulesPage.updated')}</p>

        <nav className="rules-toc" aria-label={t('rulesPage.contents')}>
          <span className="rules-toc__title">{t('rulesPage.contents')}</span>
          {RULE_GROUPS.map((group) => (
            <a key={group.id} href={`#${group.id}`}>
              {t(group.titleKey)}
            </a>
          ))}
        </nav>

        {RULE_GROUPS.map((group) => (
          <section key={group.id} id={group.id} className="rules-group" aria-labelledby={`${group.id}-title`}>
            <h2 id={`${group.id}-title`} className="rules-group__title">
              {t(group.titleKey)}
            </h2>
            <div className="rules-grid">
              {group.rules.map((n) => (
                <article key={n} className="rules-card">
                  <span className="rules-card__num">{String(n).padStart(2, '0')}</span>
                  <h3>{t(`rulesPage.r${n}Title` as TranslationKey)}</h3>
                  <p>{t(`rulesPage.r${n}Body` as TranslationKey)}</p>
                </article>
              ))}
            </div>
          </section>
        ))}

        <footer className="rules-footer">
          <span>
            {t('rulesPage.effective')}: <strong>{RULES_VERSION}</strong> · {VERSION_LABEL} ·{' '}
            {t('common.founded')}: <strong>{t('common.foundedDate')}</strong>
          </span>
          <div className="rules-footer__links">
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/privacy-policy">{t('common.privacy')}</Link>
            <Link to="/login">{t('common.login')}</Link>
            <Link to="/register">{t('common.register')}</Link>
            <Link to="/app">{t('common.goToApp')}</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
