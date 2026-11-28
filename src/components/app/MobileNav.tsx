interface MobileNavProps {
  membersOpen: boolean
  onOpenServers: () => void
  onOpenChannels: () => void
  onToggleMembers: () => void
  onOpenSettings: () => void
}

export function MobileNav({
  membersOpen,
  onOpenServers,
  onOpenChannels,
  onToggleMembers,
  onOpenSettings,
}: MobileNavProps) {
  return (
    <nav className="mobile-nav" aria-label="Mobil gezinme">
      <button type="button" onClick={onOpenServers}>
        <i className="fa-solid fa-layer-group" aria-hidden="true" />
        <span>Sunucular</span>
      </button>
      <button type="button" onClick={onOpenChannels}>
        <i className="fa-solid fa-hashtag" aria-hidden="true" />
        <span>Kanallar</span>
      </button>
      <button type="button" onClick={onToggleMembers} aria-pressed={membersOpen}>
        <i className="fa-solid fa-users" aria-hidden="true" />
        <span>Üyeler</span>
      </button>
      <button type="button" onClick={onOpenSettings}>
        <i className="fa-solid fa-gear" aria-hidden="true" />
        <span>Ayarlar</span>
      </button>
    </nav>
  )
}
