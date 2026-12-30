import { useEffect, useRef, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { formatMessageDateTime } from '@/lib/format'
import {
  REPORT_CATEGORIES,
  banMember,
  reportSubcategoryLabelKey,
  type ReportCategorySlug,
} from '@/lib/moderation'

export interface BanTarget {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
}

interface BanModalProps {
  target: BanTarget | null
  onClose: () => void
  onApplied: () => void
}

const DURATIONS: Array<{ days: number | null; labelKey: 'mod.day1' | 'mod.days7' | 'mod.days30' | 'mod.permanentBan' }> = [
  { days: 1, labelKey: 'mod.day1' },
  { days: 7, labelKey: 'mod.days7' },
  { days: 30, labelKey: 'mod.days30' },
  { days: null, labelKey: 'mod.permanentBan' },
]

type WizardStep = 0 | 1 | 2 | 3

export function BanModal({ target, onClose, onApplied }: BanModalProps) {
  const { t } = useI18n()
  const [category, setCategory] = useState<ReportCategorySlug | null>(null)
  const [subcategory, setSubcategory] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [days, setDays] = useState<number | null>(null)
  const [durationChosen, setDurationChosen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<WizardStep>(0)
  const stepHeadingRef = useRef<HTMLSpanElement>(null)
  const prevStepRef = useRef<WizardStep>(0)

  // Adım değişince odağı adım başlığına taşı (ilk açılışta Overlay'in odağı korunur).
  useEffect(() => {
    if (prevStepRef.current === step) return
    prevStepRef.current = step
    stepHeadingRef.current?.focus({ preventScroll: true })
  }, [step])

  if (!target) return null

  const activeCategory = REPORT_CATEGORIES.find((item) => item.slug === category) ?? null
  const canSubmit = Boolean(category && subcategory && durationChosen && reason.trim() && !busy)
  const untilLabel = !durationChosen
    ? '—'
    : days === null
      ? t('mod.permanent')
      : formatMessageDateTime(new Date(Date.now() + days * 86_400_000).toISOString())
  const stepLabel = t('ban.wizard.stepOf').replace('{n}', String(step + 1))

  async function handleApply() {
    if (!canSubmit || !category || !subcategory) return
    setBusy(true)
    setError(null)
    try {
      await banMember(target!.id, category, subcategory, reason.trim(), days)
      onApplied()
      onClose()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : ''
      setError(
        message.includes('rank_too_low')
          ? t('mod.unauthorizedBody')
          : errorMessage(cause, t('mod.applyBan')),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay open={Boolean(target)} onClose={onClose} labelledBy="ban-title" className="small-modal ban-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">
            <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')}
          </span>
          <h2 id="ban-title">{t('mod.applyBan')}</h2>
        </div>
        <button type="button" className="modal-close" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body ban-modal__body">
        <div className="report-progress" aria-label={stepLabel}>
          <span>{stepLabel}</span>
          <div className="report-progress__bar" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={4}>
            <span style={{ width: `${((step + 1) / 4) * 100}%` }} />
          </div>
        </div>

        {step === 0 && (
          <div className="report-step" key="step-0">
            <div className="ban-target">
              <Avatar src={target.avatar_url} name={target.display_name} size={44} />
              <span>
                <strong>{target.display_name}</strong>
                <small>@{target.username}</small>
              </span>
            </div>

            <span className="report-modal__label" tabIndex={-1} ref={stepHeadingRef}>
              {t('mod.category')}
            </span>
            <div className="report-categories" role="radiogroup" aria-label={t('mod.category')}>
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
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && activeCategory && (
          <div className="report-step" key="step-1">
            <span className="report-modal__label" tabIndex={-1} ref={stepHeadingRef}>
              {t('mod.subcategory')}
            </span>
            <div className="report-subs report-subs--column" role="radiogroup" aria-label={t('mod.subcategory')}>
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
            <span className="report-modal__label" tabIndex={-1} ref={stepHeadingRef}>
              {t('mod.banDuration')}
            </span>
            <div className="ban-durations" role="radiogroup" aria-label={t('mod.banDuration')}>
              {DURATIONS.map((option) => (
                <button
                  key={option.labelKey}
                  type="button"
                  role="radio"
                  aria-checked={durationChosen && days === option.days}
                  className={`report-sub ${durationChosen && days === option.days ? 'is-active' : ''}`}
                  onClick={() => {
                    setDays(option.days)
                    setDurationChosen(true)
                    setStep(3)
                  }}
                >
                  {t(option.labelKey)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="report-step" key="step-3">
            <span className="report-modal__label" tabIndex={-1} ref={stepHeadingRef}>
              {t('ban.wizard.reasonSummary')}
            </span>

            <label className="field report-modal__reason">
              <span className="field__label">
                {t('mod.banReason')} <small>{reason.length}/500</small>
              </span>
              <textarea
                value={reason}
                maxLength={500}
                rows={3}
                placeholder={t('mod.banReasonPh')}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>

            <div className="report-summary" aria-label={t('mod.banSummary')}>
              <div className="report-summary__row">
                <span>{t('mod.banSummary')}</span>
                <strong>
                  {target.display_name} · @{target.username}
                </strong>
              </div>
              <div className="report-summary__row">
                <span>{t('mod.category')}</span>
                <strong>
                  {activeCategory
                    ? `${t(activeCategory.labelKey)}${subcategory && reportSubcategoryLabelKey(activeCategory.slug, subcategory) ? ` / ${t(reportSubcategoryLabelKey(activeCategory.slug, subcategory)!)}` : ''}`
                    : '—'}
                </strong>
              </div>
              <div className="report-summary__row">
                <span>{t('mod.banUntil')}</span>
                <strong>{untilLabel}</strong>
              </div>
            </div>

            {error && (
              <div className="settings-notice settings-notice--error" role="alert">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
              </div>
            )}
          </div>
        )}

        <div className="modal-actions report-modal__actions">
          {step === 0 && (
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
              {t('common.cancel')}
            </button>
          )}
          {step > 0 && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setStep((step - 1) as WizardStep)}
              disabled={busy}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
            </button>
          )}
          {step === 3 && (
            <>
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => void handleApply()}
                disabled={!canSubmit}
              >
                {busy ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> {t('auth.sending')}
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.applyBan')}
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </Overlay>
  )
}
