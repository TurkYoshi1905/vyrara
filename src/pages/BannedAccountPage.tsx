import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { localeForLanguage } from '@/lib/format'
import {
  clearBanSnapshot,
  isBanActive,
  readBanSnapshot,
  reportCategoryLabelKey,
  reportSubcategoryLabelKey,
} from '@/lib/moderation'
import { VERSION_LABEL } from '@/version'
import '@/styles/waiting.css'

export function BannedAccountPage() {
  const { profile, signOut } = useAuth()
  const { t, language } = useI18n()
  const snapshot = readBanSnapshot()
  const banCategory = profile?.ban_category ?? snapshot?.ban_category ?? null
  const banSubcategory = profile?.ban_subcategory ?? snapshot?.ban_subcategory ?? null
  const banReason = profile?.ban_reason ?? snapshot?.ban_reason ?? null
  const banUntil = profile?.ban_until ?? snapshot?.ban_until ?? null

  // Profil yüklüyse canlı durum profil alanlarından; değilse (çıkış sonrası) anlık görüntüden.
  const hasActiveBan = profile ? isBanActive(profile) : isBanActive(snapshot)

  useEffect(() => {
    if (snapshot && !isBanActive(snapshot)) clearBanSnapshot()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (profile && !isBanActive(profile)) clearBanSnapshot()
  }, [profile])

  const categoryKey = reportCategoryLabelKey(banCategory)
  const subcategoryKey = reportSubcategoryLabelKey(banCategory, banSubcategory)
  const untilLabel =
    banUntil && !Number.isNaN(new Date(banUntil).getTime())
      ? new Intl.DateTimeFormat(localeForLanguage(language), {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(banUntil))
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
          {banReason && (
            <div className="waiting-row">
              <span className="waiting-row__key">{t('banned.reason')}</span>
              <span className="waiting-row__value">{banReason}</span>
            </div>
          )}
          {hasActiveBan && (
            <div className="waiting-row">
              <span className="waiting-row__key">{t('banned.until')}</span>
              <span className="waiting-row__value waiting-row__value--muted">
                {untilLabel ?? t('banned.permanent')}
              </span>
            </div>
          )}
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
