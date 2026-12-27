import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { markRulesVisited, RULES_VERSION } from '@/lib/rules'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

const RULE_SECTIONS: Array<{ number: string; titleKey: TranslationKey; bodyKey: TranslationKey }> = [
  { number: '01', titleKey: 'rulesPage.s1Title', bodyKey: 'rulesPage.s1Body' },
  { number: '02', titleKey: 'rulesPage.s2Title', bodyKey: 'rulesPage.s2Body' },
  { number: '03', titleKey: 'rulesPage.s3Title', bodyKey: 'rulesPage.s3Body' },
  { number: '04', titleKey: 'rulesPage.s4Title', bodyKey: 'rulesPage.s4Body' },
  { number: '05', titleKey: 'rulesPage.s5Title', bodyKey: 'rulesPage.s5Body' },
  { number: '06', titleKey: 'rulesPage.s6Title', bodyKey: 'rulesPage.s6Body' },
  { number: '07', titleKey: 'rulesPage.s7Title', bodyKey: 'rulesPage.s7Body' },
  { number: '08', titleKey: 'rulesPage.s8Title', bodyKey: 'rulesPage.s8Body' },
  { number: '09', titleKey: 'rulesPage.s9Title', bodyKey: 'rulesPage.s9Body' },
  { number: '10', titleKey: 'rulesPage.s10Title', bodyKey: 'rulesPage.s10Body' },
  { number: '11', titleKey: 'rulesPage.s11Title', bodyKey: 'rulesPage.s11Body' },
  { number: '12', titleKey: 'rulesPage.s12Title', bodyKey: 'rulesPage.s12Body' },
  { number: '13', titleKey: 'rulesPage.s13Title', bodyKey: 'rulesPage.s13Body' },
  { number: '14', titleKey: 'rulesPage.s14Title', bodyKey: 'rulesPage.s14Body' },
  { number: '15', titleKey: 'rulesPage.s15Title', bodyKey: 'rulesPage.s15Body' },
  { number: '16', titleKey: 'rulesPage.s16Title', bodyKey: 'rulesPage.s16Body' },
  { number: '17', titleKey: 'rulesPage.s17Title', bodyKey: 'rulesPage.s17Body' },
  { number: '18', titleKey: 'rulesPage.s18Title', bodyKey: 'rulesPage.s18Body' },
  { number: '19', titleKey: 'rulesPage.s19Title', bodyKey: 'rulesPage.s19Body' },
  { number: '20', titleKey: 'rulesPage.s20Title', bodyKey: 'rulesPage.s20Body' },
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

        <div className="rules-grid">
          {RULE_SECTIONS.map((item) => (
            <article key={item.number} className="rules-card">
              <span className="rules-card__num">{item.number}</span>
              <h2>{t(item.titleKey)}</h2>
              <p>{t(item.bodyKey)}</p>
            </article>
          ))}
        </div>

        <footer className="rules-footer">
          <span>
            {t('rulesPage.effective')}: <strong>{RULES_VERSION}</strong> · {VERSION_LABEL} ·{' '}
            {t('common.founded')}: <strong>{t('common.foundedDate')}</strong>
          </span>
          <div className="rules-footer__links">
            <Link to="/changelog">{t('common.changelog')}</Link>
            <Link to="/login">{t('common.login')}</Link>
            <Link to="/register">{t('common.register')}</Link>
            <Link to="/app">{t('common.goToApp')}</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
