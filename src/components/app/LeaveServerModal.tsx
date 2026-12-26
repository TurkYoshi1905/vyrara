import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { errorMessage } from '@/lib/error-message'
import { leaveServer } from '@/lib/social'
import type { Server } from '@/types/workspace'

interface LeaveServerModalProps {
  open: boolean
  onClose: () => void
  server: Server | null
  userId: string | null
  onLeft: (serverId: string) => void
}

export function LeaveServerModal({
  open,
  onClose,
  server,
  userId,
  onLeft,
}: LeaveServerModalProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setBusy(false)
    setError(null)
  }, [open])

  async function handleLeave() {
    if (!server || !userId || busy) return
    setBusy(true)
    setError(null)
    try {
      await leaveServer(server.id, userId)
      onLeft(server.id)
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, 'Sunucudan ayrılınamadı.'))
      setBusy(false)
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="leave-server-title" className="small-modal leave-server-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// ONAY</span>
          <h2 id="leave-server-title">Sunucudan ayrıl?</h2>
        </div>
        <button
          className="modal-close"
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          disabled={busy}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body">
        <p className="modal-lead">
          <strong>{server?.name ?? 'Bu sunucu'}</strong>dan ayrılacak ve üyeliklerin
          kaldırılacak. Sunucuya tekrar davetle dönebilirsin.
        </p>

        {server && (
          <div className="leave-server__target">
            {server.icon_url ? (
              <img src={server.icon_url} alt="" width={36} height={36} loading="lazy" />
            ) : (
              <span className="leave-server__target-letter" aria-hidden="true">
                {server.name.charAt(0).toLocaleUpperCase('tr-TR')}
              </span>
            )}
            <span>
              <strong>{server.name}</strong>
              <small>Üyeliğin anında kaldırılacak</small>
            </span>
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>
            <i className="fa-solid fa-xmark" aria-hidden="true" /> Hayır
          </button>
          <button
            className="btn btn--danger"
            type="button"
            disabled={busy || !server || !userId}
            onClick={() => void handleLeave()}
          >
            {busy ? (
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
            ) : (
              <i className="fa-solid fa-door-open" aria-hidden="true" />
            )}
            Evet, Ayrıl
          </button>
        </div>
      </div>
    </Overlay>
  )
}
