import { useCallback, useEffect, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import {
  loadFriends,
  loadRequests,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
} from '@/lib/social'
import type { FriendView, RequestView } from '@/lib/social'

type Tab = 'friends' | 'requests' | 'add'

interface FriendsModalProps {
  open: boolean
  onClose: () => void
  onOpenDm: (friend: FriendView) => void
}

export function FriendsModal({ open, onClose, onOpenDm }: FriendsModalProps) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('friends')
  const [friends, setFriends] = useState<FriendView[]>([])
  const [requests, setRequests] = useState<RequestView[]>([])
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const refresh = useCallback(async () => {
    if (!user) return
    const [nextFriends, nextRequests] = await Promise.all([
      loadFriends(user.id),
      loadRequests(user.id),
    ])
    setFriends(nextFriends)
    setRequests(nextRequests)
  }, [user])

  useEffect(() => {
    if (!open || !user) return
    setNotice(null)
    void refresh().catch((cause) =>
      setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorFriends')) }),
    )
  }, [open, user, refresh, t])

  async function run(action: () => Promise<void>, success: string) {
    if (!user) return
    setBusy(true)
    setNotice(null)
    try {
      await action()
      await refresh()
      setNotice({ kind: 'ok', text: success })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('friends.actionFailed')) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="friends-title"
      className="settings-modal friends-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('friends.eyebrow')}</span>
          <h2 id="friends-title">{t('friends.heading')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <nav className="friends-tabs" aria-label={t('friends.sectionsAria')}>
        <button
          className={tab === 'friends' ? 'is-active' : ''}
          type="button"
          onClick={() => setTab('friends')}
        >
          <i className="fa-solid fa-users" aria-hidden="true" /> {t('friends.title')}
          <span>{friends.length}</span>
        </button>
        <button
          className={tab === 'requests' ? 'is-active' : ''}
          type="button"
          onClick={() => setTab('requests')}
        >
          <i className="fa-solid fa-envelope" aria-hidden="true" /> {t('friends.requests')}
          <span>{requests.length}</span>
        </button>
        <button
          className={tab === 'add' ? 'is-active' : ''}
          type="button"
          onClick={() => setTab('add')}
        >
          <i className="fa-solid fa-user-plus" aria-hidden="true" /> {t('friends.addTab')}
        </button>
      </nav>

      <div className="friends-content">
        {notice && (
          <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
            <i
              className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
              aria-hidden="true"
            />
            <span>{notice.text}</span>
          </div>
        )}

        {tab === 'friends' && (
          <section className="settings-section">
            <h3>{t('friends.myFriends')}</h3>
            <p className="settings-lead">{t('friends.myFriendsLead')}</p>
            <div className="settings-member-list">
              {friends.map((friend) => (
                <div key={friend.id} className="settings-member-row">
                  <Avatar
                    className={`settings-member__avatar status-${friend.status}`}
                    src={friend.avatar_url}
                    name={friend.display_name}
                    status={friend.status}
                    showStatus
                    size={32}
                  />
                  <span className="settings-member__names">
                    <strong>{friend.display_name}</strong>
                    <small>@{friend.username}</small>
                  </span>
                  <button
                    className="btn btn--ghost friends-action"
                    type="button"
                    onClick={() => {
                      onOpenDm(friend)
                      onClose()
                    }}
                  >
                    <i className="fa-regular fa-message" aria-hidden="true" /> {t('friends.message')}
                  </button>
                  <button
                    className="icon-button icon-button--danger"
                    type="button"
                    title={t('friends.removeFriend')}
                    aria-label={t('friends.removeAria').replace('{name}', friend.display_name)}
                    disabled={busy}
                    onClick={() =>
                      void run(() => removeFriend(user!.id, friend.id), t('friends.removedNotice'))
                    }
                  >
                    <i className="fa-solid fa-user-xmark" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {friends.length === 0 && (
                <p className="settings-footnote">{t('friends.empty')}</p>
              )}
            </div>
          </section>
        )}

        {tab === 'requests' && (
          <section className="settings-section">
            <h3>{t('friends.pendingTitle')}</h3>
            <p className="settings-lead">{t('friends.pendingLead')}</p>
            <div className="settings-member-list">
              {requests.map((request) => (
                <div key={request.id} className="settings-member-row">
                  <Avatar
                    className={`settings-member__avatar status-${request.memberStatus}`}
                    src={request.avatar_url}
                    name={request.display_name}
                    status={request.memberStatus}
                    showStatus
                    size={32}
                  />
                  <span className="settings-member__names">
                    <strong>{request.display_name}</strong>
                    <small>@{request.username}</small>
                  </span>
                  <button
                    className="btn btn--ghost friends-action"
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, true),
                        t('friends.acceptedNotice'),
                      )
                    }
                  >
                    <i className="fa-solid fa-check" aria-hidden="true" /> {t('friends.accept')}
                  </button>
                  <button
                    className="icon-button icon-button--danger"
                    type="button"
                    title={t('friends.reject')}
                    aria-label={t('friends.rejectAria').replace('{name}', request.display_name)}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, false),
                        t('friends.rejectedNotice'),
                      )
                    }
                  >
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {requests.length === 0 && <p className="settings-footnote">{t('friends.noRequests')}</p>}
            </div>
          </section>
        )}

        {tab === 'add' && (
          <section className="settings-section">
            <h3>{t('friends.addByUsername')}</h3>
            <p className="settings-lead">{t('friends.addByUsernameHint')}</p>
            <form
              className="auth-form"
              onSubmit={(event) => {
                event.preventDefault()
                void run(async () => {
                  if (!user) return
                  await sendFriendRequest(user.id, username)
                  setUsername('')
                }, t('friends.requestSentNotice'))
              }}
            >
              <label className="field">
                <span className="field__label">{t('friends.username')}</span>
                <span className="field__control field__control--prefix">
                  <span className="field__prefix">@</span>
                  <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value.toLowerCase())}
                    placeholder="kullanici_adi"
                    maxLength={20}
                    required
                  />
                </span>
              </label>
              <button
                className="btn btn--primary"
                type="submit"
                disabled={busy || !username.trim()}
              >
                <i className="fa-solid fa-user-plus" aria-hidden="true" /> {t('friends.sendRequest')}
              </button>
            </form>
          </section>
        )}
      </div>
    </Overlay>
  )
}
