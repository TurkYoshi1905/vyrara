import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useI18n } from '@/hooks/useI18n'
import { startMicLoopbackTest } from '@/lib/audio'
import type { MicLoopbackHandle } from '@/lib/audio'
import {
  getPermissionStatus,
  requestMicrophoneAccess,
  requestNotificationAccess,
  resetPermissionsOnboarding,
} from '@/lib/permissions'
import type { PermissionKind, PermStatus } from '@/lib/permissions'
import { subscribeToPush, unsubscribeFromPush } from '@/lib/notifications'
import { requestPermissionsExplanation } from '@/lib/permissions'

interface PermissionsPanelProps {
  userId: string | null
  /** Modal içindeyse "tekrar göster" satırı gizlenir. */
  compact?: boolean
}

const ROWS: Array<{ kind: PermissionKind; icon: string; titleKey: 'permissions.headphones' | 'permissions.microphone' | 'permissions.notifications' | 'permissions.files'; descKey: 'permissions.headphonesDesc' | 'permissions.microphoneDesc' | 'permissions.notificationsDesc' | 'permissions.filesDesc' }> = [
  { kind: 'headphones', icon: 'fa-headphones', titleKey: 'permissions.headphones', descKey: 'permissions.headphonesDesc' },
  { kind: 'microphone', icon: 'fa-microphone', titleKey: 'permissions.microphone', descKey: 'permissions.microphoneDesc' },
  { kind: 'notifications', icon: 'fa-bell', titleKey: 'permissions.notifications', descKey: 'permissions.notificationsDesc' },
  { kind: 'files', icon: 'fa-folder-open', titleKey: 'permissions.files', descKey: 'permissions.filesDesc' },
]

export function PermissionsPanel({ userId, compact = false }: PermissionsPanelProps) {
  const { t } = useI18n()
  const [statuses, setStatuses] = useState<Record<PermissionKind, PermStatus>>({
    headphones: 'unknown',
    microphone: 'unknown',
    notifications: 'unknown',
    files: 'unknown',
  })
  const [busy, setBusy] = useState<PermissionKind | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const loopbackHandleRef = useRef<MicLoopbackHandle | null>(null)
  const [headphonesOn, setHeadphonesOn] = useState(false)

  const refresh = useCallback(async () => {
    const [headphones, microphone, notifications, files] = await Promise.all([
      getPermissionStatus('headphones'),
      getPermissionStatus('microphone'),
      getPermissionStatus('notifications'),
      getPermissionStatus('files'),
    ])
    setStatuses({ headphones, microphone, notifications, files })
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function statusLabel(status: PermStatus): string {
    switch (status) {
      case 'granted':
        return t('permissions.statusGranted')
      case 'denied':
        return t('permissions.statusDenied')
      case 'prompt':
        return t('permissions.statusPrompt')
      case 'unsupported':
        return t('permissions.statusUnsupported')
      default:
        return t('permissions.statusUnknown')
    }
  }

  useEffect(() => {
    return () => {
      loopbackHandleRef.current?.stop()
      loopbackHandleRef.current = null
    }
  }, [])

  async function handleHeadphones() {
    if (loopbackHandleRef.current) {
      loopbackHandleRef.current.stop()
      loopbackHandleRef.current = null
      setHeadphonesOn(false)
      return
    }
    setBusy('headphones')
    try {
      loopbackHandleRef.current = await startMicLoopbackTest(null)
      setHeadphonesOn(true)
      setStatuses((c) => ({ ...c, headphones: 'granted' }))
    } catch {
      setStatuses((c) => ({ ...c, headphones: 'unknown' }))
    } finally {
      setBusy(null)
    }
  }

  async function handleMicrophone() {
    setBusy('microphone')
    try {
      const ok = await requestMicrophoneAccess()
      setStatuses((c) => ({ ...c, microphone: ok ? 'granted' : 'denied' }))
    } finally {
      setBusy(null)
    }
  }

  async function handleNotifications() {
    setBusy('notifications')
    try {
      const grantedNow = await requestNotificationAccess()
      if (grantedNow && userId) await subscribeToPush(userId)
      if (!grantedNow && userId) await unsubscribeFromPush(userId)
      await refresh()
    } finally {
      setBusy(null)
    }
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files && event.target.files.length > 0) {
      setStatuses((c) => ({ ...c, files: 'granted' }))
    }
    event.target.value = ''
  }

  return (
    <div className="permissions-panel">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleFiles}
      />
      {ROWS.map((row) => {
        const status = statuses[row.kind]
        const isBusy = busy === row.kind
        return (
          <div key={row.kind} className="permissions-row">
            <span className="permissions-row__icon" aria-hidden="true">
              <i className={`fa-solid ${row.icon}`} />
            </span>
            <span className="permissions-row__body">
              <span className="permissions-row__title">{t(row.titleKey)}</span>
              <span className="permissions-row__desc">{t(row.descKey)}</span>
              {status === 'denied' && (
                <span className="permissions-row__hint">{t('permissions.deniedHint')}</span>
              )}
            </span>
            <span className="permissions-row__side">
              <span className={`permissions-status is-${status}`}>{statusLabel(status)}</span>
              {row.kind === 'headphones' && (
                <button
                  type="button"
                  className="btn btn--ghost permissions-row__btn"
                  disabled={isBusy}
                  aria-pressed={headphonesOn}
                  onClick={() => void handleHeadphones()}
                >
                  {headphonesOn ? t('audio.stopTest') : t('permissions.test')}
                </button>
              )}
              {row.kind === 'files' && status !== 'granted' && (
                <button
                  type="button"
                  className="btn btn--ghost permissions-row__btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t('permissions.allow')}
                </button>
              )}
              {row.kind === 'microphone' && status !== 'granted' && (
                <button
                  type="button"
                  className="btn btn--ghost permissions-row__btn"
                  disabled={isBusy}
                  onClick={() => void handleMicrophone()}
                >
                  {t('permissions.allow')}
                </button>
              )}
              {row.kind === 'notifications' && status !== 'granted' && status !== 'unsupported' && (
                <button
                  type="button"
                  className="btn btn--primary permissions-row__btn"
                  disabled={isBusy}
                  onClick={() => void handleNotifications()}
                >
                  {t('permissions.allow')}
                </button>
              )}
            </span>
          </div>
        )
      })}
      {!compact && (
        <button
          type="button"
          className="btn btn--ghost permissions-again"
          onClick={() => {
            resetPermissionsOnboarding()
            requestPermissionsExplanation()
          }}
        >
          <i className="fa-solid fa-rotate-left" aria-hidden="true" /> {t('permissions.showAgain')}
        </button>
      )}
    </div>
  )
}
