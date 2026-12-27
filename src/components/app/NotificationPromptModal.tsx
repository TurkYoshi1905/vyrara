import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import {
  getDesktopNotificationPermission,
  requestDesktopNotificationPermission,
} from '@/lib/notifications'

const DISMISSED_KEY = 'vyrara.notifPrompt.dismissed'
const SESSION_SHOWN_KEY = 'vyrara.notifPrompt.sessionShown'

function isDismissedForever(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === 'true'
  } catch {
    return false
  }
}

export function NotificationPromptModal() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [dontAskAgain, setDontAskAgain] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isDismissedForever()) return
    try {
      if (sessionStorage.getItem(SESSION_SHOWN_KEY) === 'true') return
    } catch {
      // yoksay
    }
    const perm = getDesktopNotificationPermission()
    if (perm !== 'default') return

    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_SHOWN_KEY, 'true')
      } catch {
        // yoksay
      }
      setOpen(true)
    }, 1400)

    return () => window.clearTimeout(timer)
  }, [])

  function handleDismiss() {
    if (dontAskAgain) {
      try {
        localStorage.setItem(DISMISSED_KEY, 'true')
      } catch {
        // yoksay
      }
    }
    setOpen(false)
  }

  async function handleAllow() {
    setBusy(true)
    try {
      const result = await requestDesktopNotificationPermission()
      if (result === 'granted' || result === 'denied' || dontAskAgain) {
        try {
          localStorage.setItem(DISMISSED_KEY, 'true')
        } catch {
          // yoksay
        }
      }
      setOpen(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={handleDismiss}
      labelledBy="notif-prompt-title"
      className="settings-modal compact-modal notif-prompt-modal"
    >
      <div className="notif-prompt">
        <div className="notif-prompt__head">
          <span className="notif-prompt__icon" aria-hidden="true">
            <i className="fa-solid fa-bell" />
          </span>
          <div>
            <h2 id="notif-prompt-title">{t('notifPrompt.title')}</h2>
            <p>{t('notifPrompt.lead')}</p>
          </div>
        </div>

        <ul className="notif-prompt__list">
          <li>
            <i className="fa-solid fa-at" aria-hidden="true" />
            <span>{t('notifPrompt.bulletMention')}</span>
          </li>
          <li>
            <i className="fa-solid fa-comment-dots" aria-hidden="true" />
            <span>{t('notifPrompt.bulletDm')}</span>
          </li>
          <li>
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            <span>{t('notifPrompt.bulletFriend')}</span>
          </li>
        </ul>

        <label className="notif-prompt__check">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(event) => setDontAskAgain(event.target.checked)}
          />
          <span>{t('notifPrompt.dontAsk')}</span>
        </label>

        <div className="compact-modal__actions">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={busy}
            onClick={handleDismiss}
          >
            {t('notifPrompt.notNow')}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={busy}
            onClick={() => void handleAllow()}
          >
            <i className="fa-solid fa-bell" aria-hidden="true" /> {t('notifPrompt.allow')}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
