import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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
import '@/styles/waiting.css'

type State = 'loading' | 'ready' | 'invalid' | 'error' | 'joining'

export function InvitePage() {
  const { code } = useParams()
  const { user, loading: authLoading } = useAuth()
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const [state, setState] = useState<State>('loading')
  const [preview, setPreview] = useState<InvitePreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [limitOpen, setLimitOpen] = useState(false)

  useEffect(() => {
    if (authLoading || !code) return
    let active = true
    setState('loading')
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
        setError(errorMessage(cause, t('invitePage.loadFailed')))
        setState('error')
      })
    return () => {
      active = false
    }
  }, [code, authLoading])

  async function handleJoin() {
    if (!user || !preview || state === 'joining') return
    setState('joining')
    setError(null)
    try {
      if ((await getMyServerCount(user.id)) >= SERVER_MEMBER_LIMIT) {
        setLimitOpen(true)
        setState('ready')
        return
      }
      const redeemed = code ? await redeemInvite(code) : null
      if (!redeemed) {
        setError(t('invitePage.invalidNow'))
        setState('ready')
        return
      }
      await joinServer(preview.server_id, user.id, redeemed.temporary_until)
      localStorage.setItem(`vyrara.server.${user.id}`, preview.server_id)
      invalidateWorkspace(user.id)
      invalidateInvitePreview(code)
      const channelId = redeemed.channel_id ?? preview.channel_id
      navigate(
        `/app?server=${encodeURIComponent(preview.server_id)}${channelId ? `&channel=${encodeURIComponent(channelId)}` : ''}`,
        { replace: true },
      )
    } catch (cause) {
      setError(errorMessage(cause, t('invitePage.joinFailed')))
      setState('ready')
    }
  }

  const createdLabel = preview
    ? formatCreatedMonth(preview.created_at, localeForLanguage(language))
    : ''

  return (
    <main className="waiting-layout invite-page">
      <div className="invite-card">
        {state === 'loading' ? (
          <>
            <div className="invite-card__banner invite-card__skeleton" />
            <div className="invite-card__body">
              <div className="invite-card__icon-wrap">
                <div className="invite-card__icon invite-card__skeleton" />
              </div>
              <div className="invite-card__line invite-card__line--title invite-card__skeleton" />
              <div className="invite-card__line invite-card__skeleton" />
              <div className="invite-card__line invite-card__line--short invite-card__skeleton" />
              <div className="invite-card__button invite-card__skeleton" />
            </div>
          </>
        ) : state === 'invalid' || state === 'error' ? (
          <div className="invite-card__body invite-card__body--messages">
            <span className="auth-eyebrow">{t('invitePage.eyebrow')}</span>
            <h1>
              {state === 'invalid' ? t('invitePage.invalidTitle') : t('invitePage.loadFailedTitle')}
            </h1>
            <p className="waiting-card__lead">
              {state === 'error' ? (error ?? t('invitePage.connectionIssue')) : t('invitePage.invalidLead')}
            </p>
            <div className="waiting-actions">
              <Link className="btn btn--ghost" to="/login">
                {t('invitePage.backToLogin')}
              </Link>
            </div>
          </div>
        ) : preview ? (
          <>
            <div className="invite-card__banner">
              {preview.banner_url && <img src={preview.banner_url} alt="" />}
            </div>
            <div className="invite-card__body">
              <div className="invite-card__icon-wrap">
                {preview.icon_url ? (
                  <img
                    className="invite-card__icon"
                    src={preview.icon_url}
                    alt=""
                    width={72}
                    height={72}
                  />
                ) : (
                  <span
                    className="invite-card__icon invite-card__icon--letter"
                    aria-hidden="true"
                  >
                    {preview.server_name.charAt(0).toLocaleUpperCase('tr-TR')}
                  </span>
                )}
              </div>

              <h1 className="invite-card__name">{preview.server_name}</h1>

              <p className="invite-card__stats">
                <span>
                  <i className="invite-card__dot is-online" aria-hidden="true" />
                  {Number(preview.online_count)} {t('explore.online')}
                </span>
                <span>
                  <i className="invite-card__dot" aria-hidden="true" />
                  {Number(preview.member_count)} {t('explore.members')}
                </span>
              </p>
              {createdLabel && (
                <p className="invite-card__created">
                  {t('invitePage.createdOn')}: {createdLabel}
                </p>
              )}

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              {!user ? (
                <Link
                  className="btn btn--primary invite-card__action"
                  to={`/login?next=${encodeURIComponent(`/invite/${code}`)}`}
                >
                  {t('invitePage.joinCta')}
                </Link>
              ) : preview.is_member ? (
                <div className="invite-card__member-actions">
                  <button
                    type="button"
                    className="btn btn--primary invite-card__action"
                    onClick={() => {
                      localStorage.setItem(`vyrara.server.${user.id}`, preview.server_id)
                      navigate(
                        `/app?server=${encodeURIComponent(preview.server_id)}${preview.channel_id ? `&channel=${encodeURIComponent(preview.channel_id)}` : ''}`,
                        { replace: true },
                      )
                    }}
                  >
                    {t('invitePage.goToServer')}
                  </button>
                  <a
                    className="btn btn--ghost invite-card__external"
                    href={`/app?server=${encodeURIComponent(preview.server_id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('invitePage.openInNewTab')}
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary invite-card__action"
                  disabled={state === 'joining'}
                  onClick={() => void handleJoin()}
                >
                  {state === 'joining' ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                      {t('invitePage.joining')}
                    </>
                  ) : (
                    t('invitePage.joinCta')
                  )}
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
      <ServerLimitModal open={limitOpen} onClose={() => setLimitOpen(false)} />
    </main>
  )
}
