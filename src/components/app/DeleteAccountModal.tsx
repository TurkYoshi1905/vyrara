import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { removeSavedAccount } from '@/lib/account-switcher'
import { AUTH_ROUTES } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { supabase } from '@/lib/supabase'

interface DeleteAccountModalProps {
  open: boolean
  onClose: () => void
}

export function DeleteAccountModal({ open, onClose }: DeleteAccountModalProps) {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const expected = profile?.username ?? ''
  const matched = expected.length > 0 && confirmText.trim().toLowerCase() === expected.toLowerCase()

  useEffect(() => {
    if (!open) return
    setConfirmText('')
    setError(null)
  }, [open])

  async function handleDeleteAccount() {
    if (!user || !matched || busy) return
    setBusy(true)
    setError(null)
    try {
      const { error: rpcError } = await supabase.rpc('delete_my_account')
      if (rpcError) {
        // RPC henüz SQL Editor'dan eklenmediyse profil kaydını silip oturumu kapat.
        const { error: profileError } = await supabase.from('profiles').delete().eq('id', user.id)
        if (profileError) throw rpcError
      }
      removeSavedAccount(user.id)
      await signOut().catch(() => undefined)
      onClose()
      navigate(AUTH_ROUTES.login, { replace: true })
    } catch (cause) {
      setError(errorMessage(cause, 'Hesap silinemedi. Lütfen tekrar dene.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="delete-account-title"
      className="small-modal delete-account-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// TEHLİKELİ BÖLGE</span>
          <h2 id="delete-account-title">Hesabı kalıcı olarak sil</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body delete-account-modal__body">
        <p className="modal-lead">
          Bu işlem <strong>geri alınamaz</strong>. Onayladığında aşağıdakiler kalıcı olarak silinir:
        </p>

        <ul className="delete-account-list">
          <li>
            <i className="fa-solid fa-user-slash" aria-hidden="true" />
            <span>
              Profilin (<strong>@{expected || 'hesap'}</strong>), avatarın ve kapak görselin
            </span>
          </li>
          <li>
            <i className="fa-solid fa-comments" aria-hidden="true" />
            <span>Sunucu ve DM mesajların, arkadaş listen ve bildirimlerin</span>
          </li>
          <li>
            <i className="fa-solid fa-server" aria-hidden="true" />
            <span>Sahibi olduğun sunucular ve üyeliklerin</span>
          </li>
        </ul>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <label className="field">
          <span className="field__label">
            Onaylamak için kullanıcı adını yaz: <code>{expected}</code>
          </span>
          <span className="field__control">
            <i className="fa-solid fa-at" aria-hidden="true" />
            <input
              type="text"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder={expected || 'kullanici_adi'}
              autoFocus
            />
          </span>
        </label>

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>
            <i className="fa-solid fa-xmark" aria-hidden="true" /> Vazgeç
          </button>
          <button
            className="btn btn--danger"
            type="button"
            disabled={!matched || busy}
            onClick={() => void handleDeleteAccount()}
          >
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Siliniyor
              </>
            ) : (
              <>
                <i className="fa-solid fa-trash-can" aria-hidden="true" /> Hesabımı kalıcı sil
              </>
            )}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
