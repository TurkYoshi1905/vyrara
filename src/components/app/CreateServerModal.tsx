import { useState } from 'react'
import type { FormEvent } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { errorMessage } from '@/lib/error-message'

interface CreateServerModalProps {
  open: boolean
  onClose: () => void
  onCreate: (name: string) => Promise<void>
}

export function CreateServerModal({ open, onClose, onCreate }: CreateServerModalProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await onCreate(name)
      setName('')
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, 'Sunucu oluşturulamadı.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="create-server-title" className="small-modal">
      <header className="modal-head">
        <span className="auth-eyebrow">// YENİ SUNUCU</span>
        <h2 id="create-server-title">Yer aç.</h2>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <form className="modal-body" onSubmit={handleSubmit}>
        <p className="modal-lead">Adını ver; genel, duyurular ve ses kanalı hazır gelsin.</p>
        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <label className="field">
          <span className="field__label">Sunucu adı</span>
          <span className="field__control">
            <i className="fa-regular fa-comments" aria-hidden="true" />
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Mesela: Gece Kabini"
              minLength={2}
              maxLength={80}
              required
              autoFocus
            />
          </span>
        </label>
        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose}>
            Vazgeç
          </button>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Oluşturuluyor
              </>
            ) : (
              <>
                Sunucuyu kur <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </Overlay>
  )
}
