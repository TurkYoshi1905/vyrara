import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import '@/styles/waiting.css'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <main className="waiting-layout">
      <div className="waiting-card waiting-card--small">
        <div className="waiting-card__mark">
          <BrandMark size={52} />
        </div>
        <span className="auth-eyebrow">// {t('notFound.eyebrow')}</span>
        <h1>{t('notFound.title')}</h1>
        <p className="waiting-card__lead">{t('notFound.lead')}</p>
        <div className="waiting-actions">
          <Link className="btn btn--primary" to="/app">
            {t('notFound.back')} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  )
}
