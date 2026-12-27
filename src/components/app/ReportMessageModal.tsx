import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import {
  REPORT_CATEGORIES,
  submitReport,
  type ReportCategorySlug,
} from '@/lib/moderation'

export interface ReportTarget {
  messageId: string
  authorId: string
  authorName: string
  authorAvatar: string | null
  content: string
  createdAt: string
  serverId?: string | null
  channelId?: string | null
  dmChannelId?: string | null
}

interface ReportMessageModalProps {
  target: ReportTarget | null
  reporterId: string | null
  onClose: () => void
  onSubmitted?: () => void
}

export function ReportMessageModal({
  target,
  reporterId,
  onClose,
  onSubmitted,
}: ReportMessageModalProps) {
  const { t, language } = useI18n()
  const [category, setCategory] = useState<ReportCategorySlug | null>(null)
  const [subcategory, setSubcategory] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (target) {
      setCategory(null)
      setSubcategory(null)
      setReason('')
      setError(null)
      setDone(false)
      setBusy(false)
    }
  }, [target])

  if (!target) return null

  const activeCategory = REPORT_CATEGORIES.find((item) => item.slug === category) ?? null
  const canSubmit = Boolean(category && subcategory && reporterId && !busy)

  async function handleSubmit() {
    if (!canSubmit || !category || !subcategory || !reporterId) return
    setBusy(true)
    setError(null)
    try {
      await submitReport({
        reporterId,
        reportedUserId: target!.authorId,
        serverId: target!.serverId ?? null,
        channelId: target!.channelId ?? null,
        dmChannelId: target!.dmChannelId ?? null,
        messageId: target!.messageId,
        messageContent: target!.content,
        category,
        subcategory,
        reason,
      })
      setDone(true)
      onSubmitted?.()
    } catch (cause) {
      setError(errorMessage(cause, t('report.title')))
    } finally {
      setBusy(false)
    }
  }

  const timeLabel = new Date(target.createdAt).toLocaleString(
    localeForLanguage(language),
  )

  return (
    <Overlay
      open={Boolean(target)}
      onClose={onClose}
      labelledBy="report-title"
      className="small-modal report-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">
            <i className="fa-solid fa-flag" aria-hidden="true" /> {t('report.previewLabel')}
          </span>
          <h2 id="report-title">{t('report.title')}</h2>
        </div>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      {done ? (
        <div className="modal-body report-modal__done">
          <span className="report-modal__done-icon">
            <i className="fa-solid fa-circle-check" aria-hidden="true" />
          </span>
          <p>{t('report.sent')}</p>
          <button type="button" className="btn btn--primary" onClick={onClose} autoFocus>
            <i className="fa-solid fa-check" aria-hidden="true" /> {t('common.close')}
          </button>
        </div>
      ) : (
        <div className="modal-body report-modal__body">
          <p className="modal-lead">{t('report.lead')}</p>

          <div className="report-preview">
            <Avatar src={target.authorAvatar} name={target.authorName} size={36} />
            <div className="report-preview__meta">
              <strong>{target.authorName}</strong>
              <small>{timeLabel}</small>
              <p>{target.content.trim().slice(0, 280)}</p>
            </div>
          </div>

          <span className="report-modal__label">{t('report.categoryLabel')}</span>
          <div className="report-categories" role="radiogroup" aria-label={t('report.categoryLabel')}>
            {REPORT_CATEGORIES.map((item) => (
              <button
                key={item.slug}
                type="button"
                role="radio"
                aria-checked={category === item.slug}
                className={`report-category ${category === item.slug ? 'is-active' : ''}`}
                onClick={() => {
                  setCategory(item.slug)
                  setSubcategory(null)
                }}
              >
                <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                <span>{t(item.labelKey)}</span>
                <i
                  className={`fa-solid fa-circle${category === item.slug ? '' : '-o'} report-category__dot`}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          {activeCategory && (
            <>
              <span className="report-modal__label">{t('report.subcategoryLabel')}</span>
              <div className="report-subs" role="radiogroup" aria-label={t('report.subcategoryLabel')}>
                {activeCategory.subs.map((sub) => (
                  <button
                    key={sub.slug}
                    type="button"
                    role="radio"
                    aria-checked={subcategory === sub.slug}
                    className={`report-sub ${subcategory === sub.slug ? 'is-active' : ''}`}
                    onClick={() => setSubcategory(sub.slug)}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>
            </>
          )}

          <label className="field report-modal__reason">
            <span className="field__label">
              {t('report.reasonLabel')} <small>{reason.length}/500</small>
            </span>
            <textarea
              value={reason}
              maxLength={500}
              rows={3}
              placeholder={t('report.reasonPlaceholder')}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>

          <p className="report-modal__privacy">
            <i className="fa-solid fa-lock" aria-hidden="true" /> {t('report.privacyNote')}
          </p>

          {error && (
            <div className="settings-notice settings-notice--error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
            </div>
          )}

          <div className="modal-actions report-modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => void handleSubmit()}
              disabled={!canSubmit}
            >
              {busy ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                  {t('auth.sending')}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-flag" aria-hidden="true" /> {t('report.submit')}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </Overlay>
  )
}
