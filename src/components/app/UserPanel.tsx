import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { AudioDeviceControls } from '@/components/settings/AudioDeviceControls'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { STATUS_OPTIONS } from '@/lib/status'
import type { MemberStatus } from '@/types/workspace'

interface UserPanelProps {
  onOpenProfile: () => void
  onOpenFriends: () => void
  onOpenSettings: () => void
  onChangeStatus: (status: MemberStatus) => void
  dmActive?: boolean
}

export function UserPanel({
  onOpenProfile,
  onOpenFriends,
  onOpenSettings,
  onChangeStatus,
  dmActive = false,
}: UserPanelProps) {
  const { user, profile, signOut } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [statusOpen, setStatusOpen] = useState(false)
  const [deviceMenu, setDeviceMenu] = useState<'mic' | 'output' | null>(null)
  const panelRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!deviceMenu) return
    const handlePointerDown = (event: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setDeviceMenu(null)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeviceMenu(null)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [deviceMenu])
  const [micMuted, setMicMuted] = useState(() => localStorage.getItem('vyrara:mic-muted') === '1')
  const [deafened, setDeafened] = useState(() => localStorage.getItem('vyrara:deafened') === '1')

  const currentStatus = profile?.status ?? 'online'
  const effectiveMicMuted = micMuted || deafened

  function toggleMic() {
    if (deafened) {
      setDeafened(false)
      setMicMuted(false)
      localStorage.setItem('vyrara:deafened', '0')
      localStorage.setItem('vyrara:mic-muted', '0')
      return
    }
    const next = !micMuted
    setMicMuted(next)
    localStorage.setItem('vyrara:mic-muted', next ? '1' : '0')
  }

  function toggleDeafen() {
    const next = !deafened
    setDeafened(next)
    setMicMuted(next)
    localStorage.setItem('vyrara:deafened', next ? '1' : '0')
    localStorage.setItem('vyrara:mic-muted', next ? '1' : '0')
  }

  return (
    <footer className="user-panel" ref={panelRef}>
      <div className="user-panel__identity">
        <button
          className="user-panel__avatar-button"
          type="button"
          title={t('panel.changeStatus')}
          aria-label={t('panel.changeStatus')}
          aria-expanded={statusOpen}
          onClick={() => {
            setDeviceMenu(null)
            setStatusOpen((open) => !open)
          }}
        >
          <Avatar
            className={`user-panel__avatar status-${currentStatus}`}
            src={profile?.avatar_url}
            name={profile?.display_name ?? 'V'}
            status={currentStatus}
            showStatus
            size={40}
          />
        </button>

        <button
          className="user-panel__names"
          type="button"
          title={t('panel.openProfile')}
          aria-label={t('panel.openProfile')}
          onClick={onOpenProfile}
        >
          <strong>{profile?.display_name ?? t('common.guest')}</strong>
          <small>@{profile?.username ?? 'vyrara'}</small>
        </button>

        <div className="user-panel__voice">
          <div className="user-panel__voice-pair">
            <button
              className={`icon-button user-panel__voice-btn ${effectiveMicMuted ? 'is-off' : 'is-on'}`}
              type="button"
              title={effectiveMicMuted ? t('panel.micUnmute') : t('panel.micMute')}
              aria-label={effectiveMicMuted ? t('panel.micUnmute') : t('panel.micMute')}
              aria-pressed={effectiveMicMuted}
              onClick={toggleMic}
            >
              <i
                className={`fa-solid ${effectiveMicMuted ? 'fa-microphone-slash' : 'fa-microphone'}`}
                aria-hidden="true"
              />
            </button>
            <button
              className="icon-button user-panel__voice-chevron"
              type="button"
              title={t('audio.mic')}
              aria-label={t('audio.mic')}
              aria-haspopup="menu"
              aria-expanded={deviceMenu === 'mic'}
              onClick={() => {
                setStatusOpen(false)
                setDeviceMenu((curr) => (curr === 'mic' ? null : 'mic'))
              }}
            >
              <i className="fa-solid fa-chevron-down" aria-hidden="true" />
            </button>
          </div>
          <div className="user-panel__voice-pair">
            <button
              className={`icon-button user-panel__voice-btn ${deafened ? 'is-off' : 'is-on'}`}
              type="button"
              title={deafened ? t('panel.headphoneOn') : t('panel.headphoneOff')}
              aria-label={deafened ? t('panel.headphoneOn') : t('panel.headphoneOff')}
              aria-pressed={deafened}
              onClick={toggleDeafen}
            >
              <span className={`voice-headphone-wrap ${deafened ? 'is-slashed' : ''}`}>
                <i className="fa-solid fa-headphones" aria-hidden="true" />
              </span>
            </button>
            <button
              className="icon-button user-panel__voice-chevron"
              type="button"
              title={t('audio.output')}
              aria-label={t('audio.output')}
              aria-haspopup="menu"
              aria-expanded={deviceMenu === 'output'}
              onClick={() => {
                setStatusOpen(false)
                setDeviceMenu((curr) => (curr === 'output' ? null : 'output'))
              }}
            >
              <i className="fa-solid fa-chevron-down" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="user-panel__actions">
        <button
          className="icon-button"
          type="button"
          title={t('shell.mobileFriends')}
          aria-label={t('shell.mobileFriends')}
          onClick={onOpenFriends}
        >
          <i className="fa-solid fa-user-group" aria-hidden="true" />
        </button>
        <button
          className={`icon-button ${dmActive ? 'is-active' : ''}`}
          type="button"
          title={t('dm.title')}
          aria-label={t('dm.title')}
          onClick={() => navigate('/dm')}
        >
          <i className="fa-solid fa-comment-dots" aria-hidden="true" />
        </button>
        <button
          className="icon-button"
          type="button"
          title={t('shell.mobileSettings')}
          aria-label={t('shell.mobileSettings')}
          onClick={onOpenSettings}
        >
          <i className="fa-solid fa-gear" aria-hidden="true" />
        </button>
        <button
          className="icon-button icon-button--danger"
          type="button"
          title={t('auth.logout')}
          aria-label={t('auth.logout')}
          onClick={() => void signOut()}
        >
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
        </button>
      </div>

      {deviceMenu && (
        <div
          className="audio-device-popover"
          role="menu"
          aria-label={deviceMenu === 'mic' ? t('audio.mic') : t('audio.output')}
        >
          <div className="audio-device-popover__head">
            <span>
              <i
                className={`fa-solid ${deviceMenu === 'mic' ? 'fa-microphone' : 'fa-headphones'}`}
                aria-hidden="true"
              />{' '}
              {deviceMenu === 'mic' ? t('audio.mic') : t('audio.output')}
            </span>
            <button
              type="button"
              className="audio-device-popover__close"
              aria-label={t('audio.close')}
              onClick={() => setDeviceMenu(null)}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
          <AudioDeviceControls userId={user?.id ?? null} compact section={deviceMenu} />
        </div>
      )}

      {statusOpen && (
        <div className="status-menu" role="menu" aria-label={t('panel.statusOptions')}>
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`status-menu__item ${currentStatus === option.value ? 'is-active' : ''}`}
              type="button"
              role="menuitem"
              onClick={() => {
                onChangeStatus(option.value)
                setStatusOpen(false)
              }}
            >
              <i
                className={`fa-solid ${option.icon} status-${option.value}`}
                aria-hidden="true"
              />
              <span>{t(option.labelKey)}</span>
            </button>
          ))}
        </div>
      )}
    </footer>
  )
}
