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
  onOpenServerSettings: () => void
  onOpenProfile: () => void
  onOpenFriends: () => void
  onInvite: () => void
  canManage: boolean
  onChangeStatus: (status: MemberStatus) => void
}

export function ChannelSidebar({
  server,
  channels,
  activeChannelId,
  onSelectChannel,
  onOpenSettings,
  onOpenServerSettings,
  onOpenProfile,
  onOpenFriends,
  onInvite,
  canManage,
  onChangeStatus,
}: ChannelSidebarProps) {
  const { profile, signOut } = useAuth()
  const [statusOpen, setStatusOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const textChannels = channels.filter((channel) => channel.kind === 'text')
  const voiceChannels = channels.filter((channel) => channel.kind === 'voice')
  const currentStatus = profile?.status ?? 'online'

  return (
    <aside className="channel-sidebar" aria-label="Kanallar">
      <header className="channel-sidebar__head">
        <button
          className="channel-sidebar__title"
          type="button"
          title="Sunucu menüsü"
          aria-label="Sunucu menüsünü aç"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{server?.name ?? 'Vyrara'}</span>
          <i className="fa-solid fa-chevron-down" aria-hidden="true" />
        </button>
      </header>

      {menuOpen && (
        <div className="server-menu" role="menu" aria-label="Sunucu menüsü">
          <button
            className="server-menu__item"
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false)
              onInvite()
            }}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            <span>Üye Davet Et</span>
          </button>
          {canManage && (
            <button
              className="server-menu__item"
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onOpenServerSettings()
              }}
            >
              <i className="fa-solid fa-gear" aria-hidden="true" />
              <span>Sunucu Ayarları</span>
            </button>
          )}
        </div>
      )}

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
            title="Arkadaşlar"
            aria-label="Arkadaşları aç"
            onClick={onOpenFriends}
          >
            <i className="fa-solid fa-user-group" aria-hidden="true" />
          </button>
          <button
            className="icon-button"
            type="button"
            title="Profili düzenle"
            aria-label="Profili düzenle"
            onClick={onOpenProfile}
          >
            <i className="fa-regular fa-id-badge" aria-hidden="true" />
          </button>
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
