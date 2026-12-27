import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { formatCreatedMonth, localeForLanguage } from '@/lib/format'
import {
  getInvitePreview,
  invalidateInvitePreview,
  joinServer,
  redeemInvite,
} from '@/lib/social'
import { ServerLimitModal } from '@/components/app/ServerLimitModal'
import { SERVER_MEMBER_LIMIT, getMyServerCount, invalidateWorkspace } from '@/lib/workspace'
import type { InvitePreview } from '@/lib/social'

interface ServerInviteCardProps {
  code: string
  /** Katılım sonrası ebeveyn (workspace) yenilemesi için. */
  onJoined?: (serverId: string) => void
  /** Zaten üye ise uygulama içi geçiş için; yoksa /app?server= yönlendirmesi kullanılır. */
  onGoToServer?: (serverId: string) => void
}

type CardState = 'loading' | 'ready' | 'invalid' | 'error'

export function ServerInviteCard({ code, onJoined, onGoToServer }: ServerInviteCardProps) {
  const { user } = useAuth()
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const [state, setState] = useState<CardState>('loading')
  const [preview, setPreview] = useState<InvitePreview | null>(null)
  const [joining, setJoining] = useState(false)
  const [errorText, setErrorText] = useState<string | null>(null)
  const [limitOpen, setLimitOpen] = useState(false)

  useEffect(() => {
    let active = true
    setState('loading')
    setErrorText(null)
    void getInvitePreview(code)
      .then((data) => {
        if (!active) return
        if (data) {
          setPreview(data)
          setState('ready')
        } else {
          setState('invalid')
        }
      })
      .catch((cause) => {
        if (!active) return
        setErrorText(errorMessage(cause, t('inviteCard.loadFailed')))
        setState('error')
      })
    return () => {
      active = false
    }
  }, [code])

  async function handleJoin() {
    if (!user || !preview || joining) return
    setJoining(true)
    setErrorText(null)
    try {
      if ((await getMyServerCount(user.id)) >= SERVER_MEMBER_LIMIT) {
        setLimitOpen(true)
        return
      }
      const redeemed = await redeemInvite(code)
      if (!redeemed) {
        setErrorText(t('invitePage.invalidNow'))
        return
      }
      await joinServer(preview.server_id, user.id, redeemed.temporary_until)
      // Workspace cache'i katılım öncesi anlık görüntü içeriyor; yeni sunucu
      // listede görünsün ve yönlendirme doğru çalışsın diye zorla tazele.
      invalidateWorkspace(user.id)
      invalidateInvitePreview(code)
      const refreshed = await getInvitePreview(code, true)
      if (refreshed) setPreview(refreshed)
      onJoined?.(preview.server_id)
    } catch (cause) {
      setErrorText(errorMessage(cause, t('invitePage.joinFailed')))
    } finally {
      setJoining(false)
    }
  }

  function handleGo() {
    if (!preview) return
    if (onGoToServer) onGoToServer(preview.server_id)
    else navigate(`/app?server=${encodeURIComponent(preview.server_id)}`)
  }

  if (state === 'loading') {
    return (
      <div className="server-invite-card is-loading" aria-label={t('inviteCard.loading')}>
        <div className="server-invite-card__banner" />
        <div className="server-invite-card__body">
          <div className="server-invite-card__icon server-invite-card__skeleton" />
          <div className="server-invite-card__lines">
            <span className="server-invite-card__line server-invite-card__line--title" />
            <span className="server-invite-card__line" />
            <span className="server-invite-card__line server-invite-card__line--short" />
          </div>
        </div>
        <div className="server-invite-card__button server-invite-card__skeleton" />
      </div>
    )
  }

  if (state === 'invalid' || !preview) {
    return (
      <div className="server-invite-card is-invalid">
        <div className="server-invite-card__invalid">
          <i className="fa-solid fa-link-slash" aria-hidden="true" />
          <span>{t('inviteCard.invalid')}</span>
        </div>
      </div>
    )
  }

  const isMember = Boolean(user && preview.is_member)
  const createdLabel = formatCreatedMonth(
    preview.created_at,
    localeForLanguage(language),
  )

  return (
    <div className="server-invite-card">
      <div className="server-invite-card__banner">
        {preview.banner_url && (
          <img src={preview.banner_url} alt="" loading="lazy" />
        )}
      </div>
      <div className="server-invite-card__body">
        <div className="server-invite-card__icon-wrap">
          {preview.icon_url ? (
            <img
              className="server-invite-card__icon"
              src={preview.icon_url}
              alt=""
              width={64}
              height={64}
              loading="lazy"
            />
          ) : (
            <span className="server-invite-card__icon server-invite-card__icon--letter" aria-hidden="true">
              {preview.server_name.charAt(0).toLocaleUpperCase('tr-TR')}
            </span>
          )}
        </div>
        <h4 className="server-invite-card__name">{preview.server_name}</h4>
        <p className="server-invite-card__stats">
          <span>
            <i className="server-invite-card__dot is-online" aria-hidden="true" />
            {Number(preview.online_count)} {t('explore.online')}
          </span>
          <span>
            <i className="server-invite-card__dot" aria-hidden="true" />
            {Number(preview.member_count)} {t('explore.members')}
          </span>
        </p>
        {createdLabel && (
          <p className="server-invite-card__created">{t('invitePage.createdOn')}: {createdLabel}</p>
        )}
        {errorText && (
          <p className="server-invite-card__error" role="alert">
            {errorText}
          </p>
        )}
      </div>

      {!user ? (
        <Link
          className="btn btn--primary server-invite-card__action"
          to={`/login?next=${encodeURIComponent(`/invite/${code}`)}`}
        >
          {t('invitePage.joinCta')}
        </Link>
      ) : isMember ? (
        <button
          type="button"
          className="btn btn--primary server-invite-card__action"
          onClick={handleGo}
        >
          {t('invitePage.goToServer')}
        </button>
      ) : (
        <button
          type="button"
          className="btn btn--primary server-invite-card__action"
          disabled={joining}
          onClick={() => void handleJoin()}
        >
          {joining ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
              {t('invitePage.joining')}
            </>
          ) : (
            t('invitePage.joinCta')
          )}
        </button>
      )}
      <ServerLimitModal open={limitOpen} onClose={() => setLimitOpen(false)} />
    </div>
  )
}
