import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import {
  reportCategoryLabelKey,
  reportSubcategoryLabelKey,
} from '@/lib/moderation'
import { VERSION_LABEL } from '@/version'
import '@/styles/waiting.css'

export function BannedAccountPage() {
  const { profile, signOut } = useAuth()
  const { t } = useI18n()

  const categoryKey = reportCategoryLabelKey(profile?.ban_category)
  const subcategoryKey = reportSubcategoryLabelKey(
    profile?.ban_category,
    profile?.ban_subcategory,
  )
  const untilLabel = profile?.ban_until
    ? new Date(profile.ban_until).toLocaleString('tr-TR')
    : null

  return (
    <main className="waiting-layout">
      <div className="waiting-card waiting-card--small">
        <div className="waiting-card__mark">
          <BrandMark size={52} />
        </div>
        <span className="auth-eyebrow">// {t('banned.eyebrow')}</span>
        <h1>{t('banned.title')}</h1>
        <p className="waiting-card__lead">{t('banned.lead')}</p>

        <div className="waiting-rows">
          {categoryKey && (
            <div className="waiting-row">
              <span className="waiting-row__key">{t('banned.category')}</span>
              <span className="waiting-row__value">{t(categoryKey)}</span>
            </div>
          )}
          {subcategoryKey && (
            <div className="waiting-row">
              <span className="waiting-row__key">{t('banned.subcategory')}</span>
              <span className="waiting-row__value">{t(subcategoryKey)}</span>
            </div>
          )}
          {profile?.ban_reason && (
            <div className="waiting-row">
              <span className="waiting-row__key">{t('banned.reason')}</span>
              <span className="waiting-row__value">{profile.ban_reason}</span>
            </div>
          )}
          <div className="waiting-row">
            <span className="waiting-row__key">{t('banned.until')}</span>
            <span className="waiting-row__value waiting-row__value--muted">
              {untilLabel ?? t('banned.permanent')}
            </span>
          </div>
        </div>

        <p className="waiting-card__foot">{t('banned.appeal')}</p>

        <div className="waiting-actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => void signOut()}
          >
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />{' '}
            {t('banned.signOut')}
          </button>
          <Link className="btn btn--quiet" to="/">
            {t('common.home')}
          </Link>
        </div>

        <p className="waiting-card__foot">
          Vyrara · {VERSION_LABEL} · {t('app.tagline')}
        </p>
      </div>
    </main>
  )
}
