import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import {
  loadMyReports,
  reportCategoryLabelKey,
  reportSubcategoryLabelKey,
  subscribeToReports,
  type MessageReport,
} from '@/lib/moderation'

export function MyReportsPanel() {
  const { user } = useAuth()
  const { t, language } = useI18n()
  const [reports, setReports] = useState<MessageReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!user?.id) return
    try {
      setReports(await loadMyReports(user.id))
      setError(null)
    } catch (cause) {
      setError(errorMessage(cause, t('myReports.tab')))
    } finally {
      setLoading(false)
    }
  }, [user?.id, t])

  useEffect(() => {
    void refresh()
    return subscribeToReports(() => void refresh())
  }, [refresh])

  function statusLabel(status: MessageReport['status']): string {
    if (status === 'approved') return t('mod.approved')
    if (status === 'rejected') return t('mod.rejected')
    return t('dm.pendingLabel')
  }

  if (loading) {
    return (
      <section className="settings-section">
        <h3>{t('myReports.tab')}</h3>
        <p className="settings-footnote">{t('mod.loading')}</p>
      </section>
    )
  }

  return (
    <section className="settings-section my-reports">
      <h3>
        <i className="fa-solid fa-flag" aria-hidden="true" /> {t('myReports.tab')}
      </h3>
      <p className="settings-lead">{t('myReports.lead')}</p>

      {error && (
        <div className="settings-notice settings-notice--error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
        </div>
      )}

      {reports.length === 0 ? (
        <div className="my-reports__empty">
          <i className="fa-regular fa-flag" aria-hidden="true" />
          <p>{t('myReports.empty')}</p>
        </div>
      ) : (
        <div className="my-reports__list">
          {reports.map((report) => {
            const catKey = reportCategoryLabelKey(report.category)
            const subKey = reportSubcategoryLabelKey(report.category, report.subcategory)
            return (
              <article key={report.id} className="my-report-card">
                <div className="my-report-card__head">
                  <span
                    className={`my-report-card__status is-${report.status}`}
                  >
                    {statusLabel(report.status)}
                  </span>
                  <time>
                    {new Date(report.created_at).toLocaleString(
                      localeForLanguage(language),
                    )}
                  </time>
                </div>
                <p className="my-report-card__excerpt">“{report.message_excerpt}”</p>
                <p className="my-report-card__meta">
                  {catKey ? t(catKey) : report.category}
                  {subKey ? ` · ${t(subKey)}` : ''}
                  {report.server_name ? ` · ${report.server_name}` : ''}
                  {report.channel_name ? ` · #${report.channel_name}` : ''}
                </p>
                {report.reason && (
                  <p className="settings-footnote">
                    {t('myReports.yourReason')}: {report.reason}
                  </p>
                )}
                {report.review_note && (
                  <p className="settings-footnote">
                    {t('myReports.reviewNote')}: {report.review_note}
                    {report.reviewer_name ? ` — ${report.reviewer_name}` : ''}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
