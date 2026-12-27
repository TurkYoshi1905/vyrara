import { useEffect, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { hasPendingOutgoingRequest, loadFriends, sendFriendRequest } from '@/lib/social'
import { STATUS_OPTIONS } from '@/lib/status'
import type { CustomRole } from '@/types/server-settings'
import type { WorkspaceMember } from '@/types/workspace'

interface UserProfileModalProps {
  open: boolean
  onClose: () => void
  member: WorkspaceMember | null
  /** Sunucu içinden açıldıysa o sunucudaki katılım tarihi; yoksa profil oluşturma tarihi. */
  joinedAt?: string | null
  roles?: CustomRole[]
  onMessage: (member: WorkspaceMember) => void
  onEditSelf: () => void
}

function formatJoinDate(value?: string): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}.${month}.${year}`
}

export function UserProfileModal({
  open,
  onClose,
  member,
  joinedAt: joinedAtProp,
  roles = [],
  onMessage,
  onEditSelf,
}: UserProfileModalProps) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [isFriend, setIsFriend] = useState(false)
  const [requestSent, setRequestSent] = useState(false)

  useEffect(() => {
    setNotice(null)
    setRequestSent(false)
    setIsFriend(false)
    if (!open || !user || !member || member.id === user.id) return

    let active = true
    void Promise.all([
      loadFriends(user.id),
      hasPendingOutgoingRequest(user.id, member.id),
    ])
      .then(([friends, pending]) => {
        if (!active) return
        setIsFriend(friends.some((friend) => friend.id === member.id))
        setRequestSent(pending)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [open, user, member])

  if (!member) return null
  const isSelf = member.id === user?.id
  const status = STATUS_OPTIONS.find((option) => option.value === member.status)
  const profileJoinedAt = formatJoinDate(member.created_at)
  const serverJoinedAt = formatJoinDate(joinedAtProp ?? undefined)

  async function handleAddFriend() {
    if (!user || !member || busy || isFriend || requestSent) return
    setBusy(true)
    setNotice(null)
    try {
      await sendFriendRequest(user.id, member.username)
      setRequestSent(true)
      setNotice({ kind: 'ok', text: t('friends.requestSentNotice') })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('errors.generic')) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="user-profile-title"
      className="settings-modal user-profile-modal"
    >
      <div
        className="user-profile__banner"
        style={member.banner_url ? { backgroundImage: `url(${member.banner_url})` } : undefined}
      >
        <button
          className="modal-close user-profile__close"
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <div className="user-profile__body">
        <div className="user-profile__top-row">
          <Avatar
            className={`user-profile__avatar status-${member.status}`}
            src={member.avatar_url}
            name={member.display_name}
            status={member.status}
            device={member.last_device}
            showMobileIndicator
            showStatus
            size={80}
          />
        </div>

        <div className="user-profile__identity">
          <div className="user-profile__name-row">
            <h2 id="user-profile-title">{member.display_name}</h2>
            <span className={`user-profile__status status-${member.status}`}>
              <i
                className={`fa-solid ${
                  member.status === 'online' && member.last_device === 'mobile'
                    ? 'fa-mobile-screen'
                    : (status?.icon ?? 'fa-circle')
                } user-profile__status-icon`}
                aria-hidden="true"
              />
              <span>
                {member.status === 'online' && member.last_device === 'mobile'
                  ? t('status.mobileOnline')
                  : status
                    ? t(status.labelKey)
                    : t('status.online')}
              </span>
            </span>
          </div>
          <span className="user-profile__handle">@{member.username}</span>
        </div>

        <div className="user-profile__card">
          <div className="user-profile__section">
            <span className="user-profile__section-label">{t('profile.aboutLabel')}</span>
            <p className="user-profile__bio">
              {member.bio?.trim() ? member.bio : t('profile.subtitle')}
            </p>
          </div>

          {(profileJoinedAt || serverJoinedAt) && (
            <div className="user-profile__section user-profile__section--row">
              <div className="user-profile__dates">
                {profileJoinedAt && (
                  <div className="user-profile__date-item">
                    <span className="user-profile__section-label">
                      {t('profile.memberSince').toUpperCase()}
                    </span>
                    <span className="user-profile__meta">
                      <i className="fa-regular fa-calendar" aria-hidden="true" />
                      {profileJoinedAt}
                    </span>
                  </div>
                )}
                {serverJoinedAt && (
                  <div className="user-profile__date-item">
                    <span className="user-profile__section-label">
                      {t('profile.serverJoined').toUpperCase()}
                    </span>
                    <span className="user-profile__meta">
                      <i className="fa-regular fa-calendar" aria-hidden="true" />
                      {serverJoinedAt}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {roles.length > 0 && (
            <div className="user-profile__section user-profile__section--row">
              <span className="user-profile__section-label">{t('profile.rolesLabel')}</span>
              <div className="member-roles-strip">
                {roles.map((role) => (
                  <span
                    key={role.id}
                    className="custom-role-chip"
                    style={{ borderColor: role.color, color: role.color }}
                  >
                    <span className="custom-role-chip__dot" style={{ background: role.color }} />
                    <span>{role.name}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {notice && (
          <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
            <span>{notice.text}</span>
          </div>
        )}

        <div className="user-profile__actions">
          {isSelf ? (
            <button
              className="btn btn--primary"
              type="button"
              onClick={() => {
                onClose()
                onEditSelf()
              }}
            >
              <i className="fa-solid fa-pen" aria-hidden="true" /> {t('profile.editProfile')}
            </button>
          ) : (
            <>
              <button
                className="btn btn--primary"
                type="button"
                onClick={() => {
                  onMessage(member)
                  onClose()
                }}
              >
                <i className="fa-solid fa-comment-dots" aria-hidden="true" /> {t('profile.message')}
              </button>
              <button
                className="btn btn--ghost"
                type="button"
                disabled={busy || isFriend || requestSent}
                onClick={() => void handleAddFriend()}
              >
                <i
                  className={
                    isFriend
                      ? 'fa-solid fa-user-check'
                      : requestSent
                        ? 'fa-solid fa-check'
                        : 'fa-solid fa-user-plus'
                  }
                  aria-hidden="true"
                />{' '}
                {isFriend
                  ? t('profile.alreadyFriends')
                  : requestSent
                    ? t('profile.requestSent')
                    : t('profile.addFriend')}
              </button>
            </>
          )}
        </div>
      </div>
    </Overlay>
  )
}
