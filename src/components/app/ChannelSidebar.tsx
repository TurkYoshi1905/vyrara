import { useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { STATUS_OPTIONS, statusIcon } from '@/lib/status'
import type { ChannelCategory, MemberStatus } from '@/types/workspace'
import type { Channel, Server } from '@/types/workspace'

interface ChannelSidebarProps {
  server: Server | null
  channels: Channel[]
  categories: ChannelCategory[]
  activeChannelId: string | null
  onCreateChannel: (categoryId: string | null) => void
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
  categories,
  activeChannelId,
  onCreateChannel,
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
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const currentStatus = profile?.status ?? 'online'

  function renderChannel(channel: Channel) {
    return (
      <button
        key={channel.id}
        className={`channel-item ${channel.id === activeChannelId ? 'is-active' : ''}`}
        type="button"
        onClick={() => onSelectChannel(channel.id)}
        aria-current={channel.id === activeChannelId ? 'true' : undefined}
      >
        <i
          className={`fa-solid ${channel.kind === 'voice' ? 'fa-volume-high' : 'fa-hashtag'}`}
          aria-hidden="true"
        />
        <span>{channel.name}</span>
        {channel.kind === 'voice' && <span className="channel-item__live">CANLI</span>}
      </button>
    )
  }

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

        {categories.map((category) => {
          const items = channels.filter((channel) => channel.category_id === category.id)
          const isCollapsed = collapsed[category.id] ?? false
          return (
            <section key={category.id} className="channel-group">
              <div className="channel-group__head">
                <button
                  className="channel-group__title channel-group__title--button"
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setCollapsed((current) => ({ ...current, [category.id]: !isCollapsed }))
                  }
                >
                  <i
                    className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`}
                    aria-hidden="true"
                  />
                  {category.name.toUpperCase()}
                </button>
                {canManage && (
                  <button
                    className="channel-group__add"
                    type="button"
                    title="Bu kategoriye kanal ekle"
                    aria-label={`${category.name} kategorisine kanal ekle`}
                    onClick={() => onCreateChannel(category.id)}
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" />
                  </button>
                )}
              </div>
              {!isCollapsed && (
                <>
                  {items.map(renderChannel)}
                  {items.length === 0 && <p className="channel-group__empty">Henüz kanal yok.</p>}
                </>
              )}
            </section>
          )
        })}

        <section className="channel-group channel-group--spaced">
          <div className="channel-group__head">
            <h3 className="channel-group__title">KANALLAR</h3>
            {canManage && (
              <button
                className="channel-group__add"
                type="button"
                title="Kanal veya kategori ekle"
                aria-label="Kanal veya kategori ekle"
                onClick={() => onCreateChannel(null)}
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
              </button>
            )}
          </div>
          {channels.filter((channel) => !channel.category_id).map(renderChannel)}
        </section>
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
