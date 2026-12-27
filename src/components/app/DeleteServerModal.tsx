import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { deleteServer } from '@/lib/server-settings'
import type { Server } from '@/types/workspace'

interface DeleteServerModalProps {
  open: boolean
  onClose: () => void
  server: Server | null
  onDeleted: (serverId: string) => void
}

export function DeleteServerModal({ open, onClose, server, onDeleted }: DeleteServerModalProps) {
  const { t } = useI18n()
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setConfirmation('')
    setError(null)
  }, [open])

  async function handleDelete() {
    if (!server || confirmation.trim() !== server.name || busy) return
    setBusy(true)
    setError(null)
    try {
      await deleteServer(server.id)
      onDeleted(server.id)
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, t('deleteServer.failed')))
      setBusy(false)
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="delete-server-title" className="small-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('deleteServer.eyebrow')}</span>
          <h2 id="delete-server-title">{t('deleteServer.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body">
        <p className="modal-lead">
          {t('deleteServer.lead').replace('{name}', server?.name ?? t('common.thisServer'))}
        </p>
        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <label className="field">
          <span className="field__label">
            {t('deleteServer.confirmHint')} <code>{server?.name}</code>
          </span>
          <span className="field__control">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder={server?.name ?? t('deleteServer.serverName')}
              autoFocus
            />
          </span>
        </label>
        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            className="btn btn--danger"
            type="button"
            disabled={busy || confirmation.trim() !== server?.name}
            onClick={() => void handleDelete()}
          >
            {busy ? (
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
            ) : (
              <i className="fa-solid fa-trash" aria-hidden="true" />
            )}
            {t('deleteServer.deleteForever')}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
