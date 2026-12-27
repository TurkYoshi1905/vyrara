import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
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
  const { t } = useI18n()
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

      if (!user) throw new Error(t('createServer.needLogin'))
      const code = parseInviteCode(inviteInput)
      if (code.length < 4) {
        throw new Error(t('createServer.invalidCodeInput'))
      }
      const serverId = await getInviteServer(code)
      if (!serverId) {
        throw new Error(t('createServer.invalidCode'))
      }
      const redeemed = await redeemInvite(code)
      if (!redeemed) {
        throw new Error(t('createServer.invalidCode'))
      }
      await joinServer(serverId, user.id, redeemed.temporary_until)
      await onJoined?.(serverId)
      setInviteInput('')
      onClose()
    } catch (cause) {
      setError(
        errorMessage(
          cause,
          mode === 'create' ? t('createServer.createFailed') : t('invitePage.joinFailed'),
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
            {mode === 'create' ? t('createServer.eyebrowNew') : t('createServer.eyebrowJoin')}
          </span>
          <h2 id="create-server-title">
            {mode === 'create' ? t('createServer.titleCreate') : t('createServer.titleJoin')}
          </h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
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
          <i className="fa-solid fa-plus" aria-hidden="true" /> {t('createServer.tabCreate')}
        </button>
        <button
          className={mode === 'join' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('join')
            setError(null)
          }}
        >
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{' '}
          {t('createServer.tabJoin')}
        </button>
      </div>

      <form className="modal-body" onSubmit={handleSubmit}>
        <p className="modal-lead">
          {mode === 'create' ? t('createServer.leadCreate') : t('createServer.leadJoin')}
        </p>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'create' ? (
          <label className="field">
            <span className="field__label">{t('createServer.serverName')}</span>
            <span className="field__control">
              <i className="fa-regular fa-comments" aria-hidden="true" />
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('createServer.namePlaceholder')}
                minLength={2}
                maxLength={80}
                required
                autoFocus
              />
            </span>
          </label>
        ) : (
          <label className="field">
            <span className="field__label">{t('createServer.inviteLabel')}</span>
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
            <span className="field__hint">{t('createServer.inviteHint')}</span>
          </label>
        )}

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </button>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {mode === 'create' ? t('invite.creating') : t('invitePage.joining')}
              </>
            ) : (
              <>
                {mode === 'create' ? t('createServer.submitCreate') : t('createServer.submitJoin')}{' '}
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
