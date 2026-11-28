import { useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { STATUS_OPTIONS, statusIcon } from '@/lib/status'
import type { MemberStatus } from '@/types/workspace'
import type { Channel, Server } from '@/types/workspace'

interface ChannelSidebarProps {
  server: Server | null
  channels: Channel[]
  activeChannelId: string | null
  onSelectChannel: (channelId: string) => void
  onOpenSettings: () => void
  onChangeStatus: (status: MemberStatus) => void
}

export function ChannelSidebar({
  server,
  channels,
  activeChannelId,
  onSelectChannel,
  onOpenSettings,
  onChangeStatus,
}: ChannelSidebarProps) {
  const { profile, signOut } = useAuth()
  const [statusOpen, setStatusOpen] = useState(false)

  const textChannels = channels.filter((channel) => channel.kind === 'text')
  const voiceChannels = channels.filter((channel) => channel.kind === 'voice')
  const currentStatus = profile?.status ?? 'online'

  return (
    <aside className="channel-sidebar" aria-label="Kanallar">
      <header className="channel-sidebar__head">
        <div className="channel-sidebar__title">
          <span>{server?.name ?? 'Vyrara'}</span>
          <i className="fa-solid fa-chevron-down" aria-hidden="true" />
        </div>
      </header>

      <div className="channel-sidebar__scroll">
        {server?.description && (
          <p className="channel-sidebar__description">{server.description}</p>
        )}

        <section className="channel-group">
          <h3 className="channel-group__title">METİN KANALLARI</h3>
          {textChannels.map((channel) => (
            <button
              key={channel.id}
              className={`channel-item ${channel.id === activeChannelId ? 'is-active' : ''}`}
              type="button"
              onClick={() => onSelectChannel(channel.id)}
              aria-current={channel.id === activeChannelId ? 'true' : undefined}
            >
              <i className="fa-solid fa-hashtag" aria-hidden="true" />
              <span>{channel.name}</span>
            </button>
          ))}
        </section>

        {voiceChannels.length > 0 && (
          <section className="channel-group channel-group--spaced">
            <h3 className="channel-group__title">SES KANALLARI</h3>
            {voiceChannels.map((channel) => (
              <button
                key={channel.id}
                className={`channel-item ${channel.id === activeChannelId ? 'is-active' : ''}`}
                type="button"
                onClick={() => onSelectChannel(channel.id)}
              >
                <i className="fa-solid fa-volume-high" aria-hidden="true" />
                <span>{channel.name}</span>
                <span className="channel-item__live">CANLI</span>
              </button>
            ))}
          </section>
        )}
      </div>

      <footer className="user-panel">
        <button
          className="user-panel__identity"
          type="button"
          onClick={() => setStatusOpen((open) => !open)}
          aria-expanded={statusOpen}
          aria-label="Durumunu değiştir"
        >
          <span className={`user-panel__avatar status-${currentStatus}`}>
            {(profile?.display_name ?? 'V').slice(0, 1).toUpperCase()}
            <i
              className={`fa-solid ${statusIcon(currentStatus)} user-panel__status`}
              aria-hidden="true"
            />
          </span>
          <span className="user-panel__names">
            <strong>{profile?.display_name ?? 'Misafir'}</strong>
            <small>@{profile?.username ?? 'vyrara'}</small>
          </span>
          <i className="fa-solid fa-chevron-up user-panel__caret" aria-hidden="true" />
        </button>

        <div className="user-panel__actions">
          <button
            className="icon-button"
            type="button"
            title="Ayarlar"
            aria-label="Ayarlar"
            onClick={onOpenSettings}
          >
            <i className="fa-solid fa-gear" aria-hidden="true" />
          </button>
          <button
            className="icon-button icon-button--danger"
            type="button"
            title="Çıkış yap"
            aria-label="Çıkış yap"
            onClick={() => void signOut()}
          >
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
          </button>
        </div>

        {statusOpen && (
          <div className="status-menu" role="menu" aria-label="Durum seçenekleri">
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
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        )}
      </footer>
    </aside>
  )
}
