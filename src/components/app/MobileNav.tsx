import { useI18n } from '@/hooks/useI18n'

interface MobileNavProps {
  membersOpen: boolean
  onOpenServers: () => void
  onOpenChannels: () => void
  onOpenFriends: () => void
  onToggleMembers: () => void
  onOpenSettings: () => void
}

export function MobileNav({
  membersOpen,
  onOpenServers,
  onOpenChannels,
  onOpenFriends,
  onToggleMembers,
  onOpenSettings,
}: MobileNavProps) {
  const { t } = useI18n()
  return (
    <nav className="mobile-nav" aria-label={t('shell.mobileNavigation')}>
      <button type="button" onClick={onOpenServers}>
        <i className="fa-solid fa-layer-group" aria-hidden="true" />
        <span>{t('shell.mobileServers')}</span>
      </button>
      <button type="button" onClick={onOpenChannels}>
        <i className="fa-solid fa-hashtag" aria-hidden="true" />
        <span>{t('shell.mobileChannels')}</span>
      </button>
      <button type="button" onClick={onOpenFriends}>
        <i className="fa-solid fa-user-group" aria-hidden="true" />
        <span>{t('shell.mobileFriends')}</span>
      </button>
      <button type="button" onClick={onToggleMembers} aria-pressed={membersOpen}>
        <i className="fa-solid fa-users" aria-hidden="true" />
        <span>{t('shell.mobileMembers')}</span>
      </button>
      <button type="button" onClick={onOpenSettings}>
        <i className="fa-solid fa-gear" aria-hidden="true" />
        <span>{t('shell.mobileSettings')}</span>
      </button>
    </nav>
  )
}
