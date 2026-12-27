import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import {
  RULES_VERSION,
  acceptPlatformRules,
  hasVisitedRules,
  markRulesVisited,
  subscribeRulesVisited,
} from '@/lib/rules'

export function RulesConsentModal() {
  const { t } = useI18n()
  const { user, profile, refreshProfile } = useAuth()
  const [visited, setVisited] = useState(() => hasVisitedRules())
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const needsConsent = Boolean(
    user && profile && (!profile.rules_accepted_at || profile.rules_version !== RULES_VERSION),
  )

  useEffect(() => {
    if (!needsConsent) return
    setVisited(hasVisitedRules())
    return subscribeRulesVisited(() => setVisited(true))
  }, [needsConsent])

  if (!needsConsent) return null

  async function handleConfirm() {
    if (!user || !visited || !checked || busy) return
    setBusy(true)
    setError(null)
    try {
      await acceptPlatformRules(user.id)
      await refreshProfile()
    } catch (cause) {
      setError(errorMessage(cause, t('rulesConsent.failed')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={needsConsent}
      onClose={() => undefined}
      labelledBy="rules-consent-title"
      className="small-modal rules-consent-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('rulesConsent.eyebrow')}</span>
          <h2 id="rules-consent-title">{t('rulesConsent.title')}</h2>
        </div>
      </header>

      <div className="modal-body">
        <p className="modal-lead">{t('rulesConsent.lead')}</p>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <a
          className={`rules-consent__link ${visited ? 'is-visited' : ''}`}
          href="/rules"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            markRulesVisited()
            setVisited(true)
          }}
        >
          <i
            className={visited ? 'fa-solid fa-circle-check' : 'fa-solid fa-scale-balanced'}
            aria-hidden="true"
          />
          <span>{visited ? t('rulesConsent.viewed') : t('rulesConsent.openLink')}</span>
          <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
        </a>

        <label className={`rules-consent__check ${!visited ? 'is-locked' : ''}`}>
          <input
            type="checkbox"
            checked={checked}
            disabled={!visited}
            onChange={(event) => setChecked(event.target.checked)}
          />
          <span>{t('rulesConsent.check')}</span>
        </label>

        <div className="modal-actions">
          <button
            className="btn btn--primary"
            type="button"
            disabled={!visited || !checked || busy}
            onClick={() => void handleConfirm()}
          >
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {t('rulesConsent.saving')}
              </>
            ) : (
              <>
                <i className="fa-solid fa-check" aria-hidden="true" /> {t('rulesConsent.confirm')}
              </>
            )}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
