import { useCallback, useEffect, useMemo, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import {
  getClientDeviceId,
  loadMyDevices,
  revokeDevice,
  revokeOtherDevices,
} from '@/lib/devices'
import type { UserDeviceRow } from '@/lib/devices'
import { errorMessage } from '@/lib/error-message'
import { formatMessageDateTime, localeForLanguage } from '@/lib/format'

export interface DevicesNotice {
  kind: 'ok' | 'error'
  text: string
}

interface ConnectedDevicesProps {
  onNotice?: (notice: DevicesNotice) => void
}

type ConfirmTarget =
  | { type: 'single'; device: UserDeviceRow }
  | { type: 'others' }

function kindIcon(kind: string | null): string {
  if (kind === 'mobile') return 'fa-mobile-screen'
  if (kind === 'tablet') return 'fa-tablet-screen-button'
  return 'fa-desktop'
}

export function ConnectedDevices({ onNotice }: ConnectedDevicesProps) {
  const { t, language } = useI18n()
  const [devices, setDevices] = useState<UserDeviceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const myDeviceId = useMemo(() => getClientDeviceId(), [])
  const locale = localeForLanguage(language)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadFailed(false)
    try {
      setDevices(await loadMyDevices())
    } catch (cause) {
      console.warn('[Vyrara] Cihazlar yüklenemedi:', cause)
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function formatDeviceDate(value: string): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return formatMessageDateTime(value) || '—'
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  }

  function deviceName(device: UserDeviceRow): string {
    const browser =
      !device.browser || device.browser.includes('Bilinmeyen')
        ? t('devices.unknownBrowser')
        : device.browser
    const os =
      !device.os || device.os.includes('Bilinmeyen')
        ? t('devices.unknownOs')
        : device.os
    return `${browser} · ${os}`
  }

  const hasOtherActive = devices.some(
    (device) => device.client_device_id !== myDeviceId && !device.revoked_at,
  )

  async function handleConfirmRevoke() {
    if (!confirm || busy) return
    setBusy(true)
    setConfirmError(null)
    try {
      if (confirm.type === 'single') await revokeDevice(confirm.device.id)
      else await revokeOtherDevices()
      setConfirm(null)
      onNotice?.({ kind: 'ok', text: t('devices.revokeSuccess') })
      await load()
    } catch (cause) {
      setConfirmError(errorMessage(cause, t('errors.generic')))
    } finally {
      setBusy(false)
    }
  }

  function closeConfirm() {
    if (busy) return
    setConfirm(null)
    setConfirmError(null)
  }

  return (
    <div className="account-switcher">
      <div className="account-switcher__head">
        <div>
          <h4>{t('devices.title')}</h4>
        </div>
      </div>

      {loading ? (
        <p className="settings-footnote" role="status">
          <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
        </p>
      ) : loadFailed ? (
        <div className="settings-notice settings-notice--error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
          <span>{t('devices.loadError')}</span>
          <button className="btn btn--ghost" type="button" onClick={() => void load()}>
            <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          </button>
        </div>
      ) : devices.length === 0 ? (
        <p className="settings-footnote">{t('devices.empty')}</p>
      ) : (
        <>
          <div className="account-switcher__list">
            {devices.map((device) => {
              const isCurrent = device.client_device_id === myDeviceId
              const revoked = Boolean(device.revoked_at)
              return (
                <div
                  key={device.id}
                  className={`account-switcher__item ${isCurrent ? 'is-current' : ''}`}
                >
                  <i className={`fa-solid ${kindIcon(device.device_kind)}`} aria-hidden="true" />
                  <div className="account-switcher__meta">
                    <strong>
                      {deviceName(device)}{' '}
                      {isCurrent && (
                        <span className="account-switcher__badge">{t('devices.thisDevice')}</span>
                      )}
                    </strong>
                    <small>
                      {t('devices.lastLogin')}: {formatDeviceDate(device.last_login_at)} ·{' '}
                      {t('devices.lastSeen')}: {formatDeviceDate(device.last_seen_at)}
                    </small>
                    <small>{revoked ? t('devices.revoked') : t('devices.active')}</small>
                  </div>
                  {!isCurrent && !revoked && (
                    <button
                      className="btn btn--ghost account-switcher__switch"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setConfirmError(null)
                        setConfirm({ type: 'single', device })
                      }}
                    >
                      <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />{' '}
                      {t('devices.revokeDevice')}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {hasOtherActive && (
            <button
              className="btn btn--danger settings-action"
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirmError(null)
                setConfirm({ type: 'others' })
              }}
            >
              <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />{' '}
              {t('devices.revokeOthers')}
            </button>
          )}
        </>
      )}

      <Overlay
        open={confirm !== null}
        onClose={closeConfirm}
        labelledBy="revoke-device-title"
        className="small-modal"
      >
        <header className="modal-head">
          <div>
            <span className="auth-eyebrow">{t('devices.title')}</span>
            <h2 id="revoke-device-title">{t('devices.revokeConfirmTitle')}</h2>
          </div>
          <button
            className="modal-close"
            type="button"
            onClick={closeConfirm}
            aria-label={t('common.close')}
            disabled={busy}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>

        <div className="modal-body">
          <p className="modal-lead">
            {confirm?.type === 'others'
              ? t('devices.revokeOthersConfirmBody')
              : confirm?.type === 'single'
                ? `${deviceName(confirm.device)} — ${t('devices.revokeConfirmBody')}`
                : t('devices.revokeConfirmBody')}
          </p>
          {confirmError && (
            <div className="settings-notice settings-notice--error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{confirmError}</span>
            </div>
          )}
          <div className="modal-actions">
            <button className="btn btn--ghost" type="button" onClick={closeConfirm} disabled={busy}>
              {t('common.cancel')}
            </button>
            <button
              className="btn btn--danger"
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmRevoke()}
            >
              {busy ? (
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
              ) : (
                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
              )}{' '}
              {confirm?.type === 'others' ? t('devices.revokeOthers') : t('devices.revokeDevice')}
            </button>
          </div>
        </div>
      </Overlay>
    </div>
  )
}
