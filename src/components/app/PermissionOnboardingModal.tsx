import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { PermissionsPanel } from '@/components/settings/PermissionsPanel'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import {
  PERMISSIONS_EXPLAIN_EVENT,
  dismissForSession,
  dismissForever,
  shouldShowPermissionsOnboarding,
} from '@/lib/permissions'

/**
 * İlk kurulum izin bilgilendirmesi. Açılışta kendiliğinden ASLA açılmaz;
 * yalnızca ilgili tetikleyiciler 'vyrara:permissions-explain' olayı ateşler
 * (mikrofon testi, bildirim çubuğu, Ayarlar isteği).
 */
export function PermissionOnboardingModal() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [dontAskAgain, setDontAskAgain] = useState(false)

  useEffect(() => {
    const handler = () => {
      if (shouldShowPermissionsOnboarding()) setOpen(true)
    }
    window.addEventListener(PERMISSIONS_EXPLAIN_EVENT, handler)
    return () => window.removeEventListener(PERMISSIONS_EXPLAIN_EVENT, handler)
  }, [])

  function handleClose() {
    if (dontAskAgain) {
      dismissForever()
    } else {
      dismissForSession()
    }
    setOpen(false)
  }

  return (
    <Overlay
      open={open}
      onClose={handleClose}
      labelledBy="permissions-title"
      className="settings-modal compact-modal permissions-modal"
    >
      <div className="permissions-onboarding">
        <div className="permissions-onboarding__head">
          <span className="permissions-onboarding__icon" aria-hidden="true">
            <i className="fa-solid fa-shield-halved" />
          </span>
          <div>
            <h2 id="permissions-title">{t('permissions.title')}</h2>
            <p>{t('permissions.lead')}</p>
          </div>
        </div>

        <PermissionsPanel userId={user?.id ?? null} compact />

        <label className="permissions-onboarding__check">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(event) => setDontAskAgain(event.target.checked)}
          />
          <span>{t('permissions.dontAsk')}</span>
        </label>

        <div className="compact-modal__actions">
          <button type="button" className="btn btn--primary" onClick={handleClose}>
            {t('permissions.notNow')}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
