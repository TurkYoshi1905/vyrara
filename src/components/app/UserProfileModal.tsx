import { useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { STATUS_OPTIONS } from '@/lib/status'
import { sendFriendRequest } from '@/lib/social'
import type { WorkspaceMember } from '@/types/workspace'

interface UserProfileModalProps {
  open: boolean
  onClose: () => void
  member: WorkspaceMember | null
  onMessage: (member: WorkspaceMember) => void
  onEditSelf: () => void
}

export function UserProfileModal({
  open,
  onClose,
  member,
  onMessage,
  onEditSelf,
}: UserProfileModalProps) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (!member) return null
  const isSelf = member.id === user?.id
  const status = STATUS_OPTIONS.find((option) => option.value === member.status)

  async function handleAddFriend() {
    if (!user || !member) return
    setBusy(true)
    setNotice(null)
    try {
      await sendFriendRequest(user.id, member.username)
      setNotice({ kind: 'ok', text: t('friends.sendRequest') })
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
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// {t('profile.title').toUpperCase()}</span>
          <h2 id="user-profile-title">{t('profile.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="user-profile__banner" aria-hidden="true">
        <span className="user-profile__pulse" />
      </div>

      <div className="user-profile__body">
        <Avatar
          className={`user-profile__avatar status-${member.status}`}
          src={member.avatar_url}
          name={member.display_name}
          status={member.status}
          showStatus
          size={72}
        />
        <h3>{member.display_name}</h3>
        <span className="user-profile__handle">@{member.username}</span>
        <span className={`user-profile__status status-${member.status}`}>
          <i className={`fa-solid ${status?.icon ?? 'fa-circle'}`} aria-hidden="true" />
          {status?.label ?? 'Çevrimiçi'}
        </span>

        {notice && (
          <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
            <span>{notice.text}</span>
          </div>
        )}

        <p className="user-profile__bio">{t('profile.subtitle')}</p>

        <div className="user-profile__actions">
          {isSelf ? (
            <button className="btn btn--primary" type="button" onClick={onEditSelf}>
              <i className="fa-solid fa-user-pen" aria-hidden="true" /> {t('profile.editProfile')}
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
                <i className="fa-regular fa-message" aria-hidden="true" /> {t('profile.message')}
              </button>
              <button
                className="btn btn--ghost"
                type="button"
                disabled={busy}
                onClick={() => void handleAddFriend()}
              >
                <i className="fa-solid fa-user-plus" aria-hidden="true" /> {t('profile.addFriend')}
              </button>
            </>
          )}
        </div>
      </div>
    </Overlay>
  )
}
