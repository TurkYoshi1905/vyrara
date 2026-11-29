import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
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
  const { signOut } = useAuth()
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
      setError(errorMessage(cause, 'Sunucu silinemedi.'))
      setBusy(false)
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="delete-server-title" className="small-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// TEHLİKELİ BÖLGE</span>
          <h2 id="delete-server-title">Sunucuyu sil.</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body">
        <p className="modal-lead">
          <strong>{server?.name ?? 'Bu sunucu'}</strong> kalıcı olarak silinecek. Kanallar,
          mesajlar, üyelikler ve davetler de gidecek. Bu işlem geri alınamaz.
        </p>
        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <label className="field">
          <span className="field__label">
            Onay için sunucu adını yaz: <code>{server?.name}</code>
          </span>
          <span className="field__control">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder={server?.name ?? 'Sunucu adı'}
              autoFocus
            />
          </span>
        </label>
        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose}>
            Vazgeç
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
            Sunucuyu kalıcı sil
          </button>
        </div>
        <button
          className="btn btn--quiet settings-action"
          type="button"
          onClick={() => void signOut()}
        >
          Çıkış yap
        </button>
      </div>
    </Overlay>
  )
}
