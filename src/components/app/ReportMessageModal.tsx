import { useEffect, useRef, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import {
  REPORT_CATEGORIES,
  reportCategoryLabelKey,
  reportSubcategoryLabelKey,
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
  /** Mesaj şifreliyse true: bildirimde içerik moderatörlerle ayrıca paylaşılır. */
  sharedContent?: boolean
}

interface ReportMessageModalProps {
  target: ReportTarget | null
  reporterId: string | null
  onClose: () => void
  onSubmitted?: () => void
}

type WizardStep = 0 | 1 | 2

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
  const [step, setStep] = useState<WizardStep>(0)
  const stepHeadingRef = useRef<HTMLSpanElement>(null)
  const prevStepRef = useRef<WizardStep>(0)

  useEffect(() => {
    if (target) {
      setCategory(null)
      setSubcategory(null)
      setReason('')
      setError(null)
      setDone(false)
      setBusy(false)
      setStep(0)
    }
  }, [target])

  // Adım değişince odağı adım başlığına taşı (ilk açılışta Overlay'in odağı korunur).
  useEffect(() => {
    if (prevStepRef.current === step) return
    prevStepRef.current = step
    stepHeadingRef.current?.focus({ preventScroll: true })
  }, [step])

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

  const timeLabel = new Date(target.createdAt).toLocaleString(localeForLanguage(language))
  const stepLabel = t('report.stepOf').replace('{n}', String(step + 1))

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
        <>
          <div className="modal-body report-modal__body">
          <div className="report-progress" aria-label={stepLabel}>
            <span>{stepLabel}</span>
            <div className="report-progress__bar" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={3}>
              <span style={{ width: `${((step + 1) / 3) * 100}%` }} />
            </div>
          </div>

          {step === 0 && (
            <div className="report-step" key="step-0">
              <p className="modal-lead">{t('report.lead')}</p>
              <div className="report-preview">
                <Avatar src={target.authorAvatar} name={target.authorName} size={36} />
                <div className="report-preview__meta">
                  <strong>{target.authorName}</strong>
                  <small>{timeLabel}</small>
                  <p>{target.content.trim().slice(0, 280)}</p>
                </div>
              </div>
              <span
                className="report-modal__label"
                tabIndex={-1}
                ref={stepHeadingRef}
              >
                {t('report.categoryLabel')}
              </span>
              <div
                className="report-categories"
                role="radiogroup"
                aria-label={t('report.categoryLabel')}
              >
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
                      setStep(1)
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
            </div>
          )}

          {step === 1 && activeCategory && (
            <div className="report-step" key="step-1">
              <span
                className="report-modal__label"
                tabIndex={-1}
                ref={stepHeadingRef}
              >
                {t('report.subcategoryLabel')}
              </span>
              <div
                className="report-subs report-subs--column"
                role="radiogroup"
                aria-label={t('report.subcategoryLabel')}
              >
                {activeCategory.subs.map((sub) => (
                  <button
                    key={sub.slug}
                    type="button"
                    role="radio"
                    aria-checked={subcategory === sub.slug}
                    className={`report-sub ${subcategory === sub.slug ? 'is-active' : ''}`}
                    onClick={() => {
                      setSubcategory(sub.slug)
                      setStep(2)
                    }}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="report-step" key="step-2">
              <span
                className="report-modal__label"
                tabIndex={-1}
                ref={stepHeadingRef}
              >
                {t('report.summaryLabel')}
              </span>
              <div className="report-summary">
                <div className="report-summary__row">
                  <span>{t('report.categoryLabel')}</span>
                  <strong>
                    {(() => {
                      const key = category ? reportCategoryLabelKey(category) : null
                      return key ? t(key) : '—'
                    })()}
                  </strong>
                </div>
                <div className="report-summary__row">
                  <span>{t('report.subcategoryLabel')}</span>
                  <strong>
                    {(() => {
                      const key =
                        category && subcategory
                          ? reportSubcategoryLabelKey(category, subcategory)
                          : null
                      return key ? t(key) : '—'
                    })()}
                  </strong>
                </div>
                <p className="report-summary__message">
                  <strong>{target.authorName}</strong> · {target.content.trim().slice(0, 200)}
                </p>
              </div>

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
              {target.sharedContent && (
                <p className="report-modal__privacy">
                  <i className="fa-solid fa-eye" aria-hidden="true" /> {t('report.sharedNote')}
                </p>
              )}

              {error && (
                <div className="settings-notice settings-notice--error" role="alert">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
                </div>
              )}

            </div>
          )}
          </div>

          <footer className="report-modal__footer">
            {step === 0 && (
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
                {t('common.cancel')}
              </button>
            )}
            {step === 1 && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setStep(0)}
                disabled={busy}
              >
                <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
              </button>
            )}
            {step === 2 && (
              <>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setStep(1)}
                  disabled={busy}
                >
                  <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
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
              </>
            )}
          </footer>
        </>
      )}
    </Overlay>
  )
}
