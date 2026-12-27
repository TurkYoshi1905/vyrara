import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { errorMessage } from '@/lib/error-message'
import { ServerLimitModal } from '@/components/app/ServerLimitModal'
import { getInviteServer, joinServer, redeemInvite } from '@/lib/social'
import { SERVER_MEMBER_LIMIT, getMyServerCount } from '@/lib/workspace'

interface CreateServerModalProps {
  open: boolean
  onClose: () => void
  onCreate: (name: string) => Promise<void>
  onJoined?: (serverId: string) => Promise<void> | void
}

function parseInviteCode(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/\/invite\/([a-zA-Z0-9_-]+)/)
  if (match?.[1]) return match[1]
  return trimmed.replace(/^\/+|\/+$/g, '')
}

export function CreateServerModal({
  open,
  onClose,
  onCreate,
  onJoined,
}: CreateServerModalProps) {
  const { user } = useAuth()
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [inviteInput, setInviteInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [limitOpen, setLimitOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setMode('create')
    setName('')
    setInviteInput('')
    setError(null)
  }, [open])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (user && (await getMyServerCount(user.id)) >= SERVER_MEMBER_LIMIT) {
        setLimitOpen(true)
        setBusy(false)
        return
      }
      if (mode === 'create') {
        await onCreate(name)
        setName('')
        onClose()
        return
      }

      if (!user) throw new Error('Sunucuya katılmak için giriş yapmalısın.')
      const code = parseInviteCode(inviteInput)
      if (code.length < 4) {
        throw new Error('Geçerli bir davet bağlantısı veya kodu gir.')
      }
      const serverId = await getInviteServer(code)
      if (!serverId) {
        throw new Error('Davet kodu geçersiz veya süresi dolmuş.')
      }
      const redeemed = await redeemInvite(code)
      if (!redeemed) {
        throw new Error('Davet kodu geçersiz veya süresi dolmuş.')
      }
      await joinServer(serverId, user.id, redeemed.temporary_until)
      await onJoined?.(serverId)
      setInviteInput('')
      onClose()
    } catch (cause) {
      setError(
        errorMessage(
          cause,
          mode === 'create' ? 'Sunucu oluşturulamadı.' : 'Sunucuya katılınamadı.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
    <Overlay open={open} onClose={onClose} labelledBy="create-server-title" className="small-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">
            {mode === 'create' ? '// YENİ SUNUCU' : '// SUNUCUYA KATIL'}
          </span>
          <h2 id="create-server-title">
            {mode === 'create' ? 'Yer aç.' : 'Bir topluluğa katıl.'}
          </h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="create-tab-row">
        <button
          className={mode === 'create' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('create')
            setError(null)
          }}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" /> Sunucu oluştur
        </button>
        <button
          className={mode === 'join' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('join')
            setError(null)
          }}
        >
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Sunucuya katıl
        </button>
      </div>

      <form className="modal-body" onSubmit={handleSubmit}>
        <p className="modal-lead">
          {mode === 'create'
            ? 'Adını ver; genel, duyurular ve ses kanalı hazır gelsin.'
            : 'Arkadaşının gönderdiği davet linkini veya kodunu yapıştırıp hemen katıl.'}
        </p>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'create' ? (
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
        ) : (
          <label className="field">
            <span className="field__label">Davet bağlantısı veya kodu</span>
            <span className="field__control">
              <i className="fa-solid fa-link" aria-hidden="true" />
              <input
                type="text"
                value={inviteInput}
                onChange={(event) => setInviteInput(event.target.value)}
                placeholder="https://vyrara.vercel.app/invite/ABC123XYZ0"
                required
                autoFocus
              />
            </span>
            <span className="field__hint">Tam davet linki veya 10 haneli davet kodu girebilirsin.</span>
          </label>
        )}

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>
            Vazgeç
          </button>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {mode === 'create' ? 'Oluşturuluyor' : 'Katılınıyor'}
              </>
            ) : (
              <>
                {mode === 'create' ? 'Sunucuyu kur' : 'Sunucuya katıl'}{' '}
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </Overlay>
    <ServerLimitModal open={limitOpen} onClose={() => setLimitOpen(false)} />
    </>
  )
}
