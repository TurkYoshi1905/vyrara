import type { DeviceKind } from '@/types/profile'
import type { MemberStatus } from '@/types/workspace'

export interface AvatarProps {
  src?: string | null
  name: string
  status?: MemberStatus
  device?: DeviceKind | null
  showMobileIndicator?: boolean
  size?: number
  shape?: 'circle' | 'squircle'
  showStatus?: boolean
  className?: string
}

function StatusBadgeSvg({
  status,
  isMobileOnline,
}: {
  status: MemberStatus
  isMobileOnline: boolean
}) {
  if (isMobileOnline) {
    return (
      <svg viewBox="0 0 12 16" width="100%" height="100%" aria-hidden="true">
        <rect x="1.5" y="1" width="9" height="14" rx="2" fill="currentColor" />
        <rect x="3" y="3" width="6" height="8.5" rx="0.6" fill="#0B0E12" />
        <circle cx="6" cy="13.2" r="0.9" fill="#0B0E12" />
      </svg>
    )
  }
  if (status === 'idle') {
    return (
      <svg viewBox="0 0 12 12" width="100%" height="100%" aria-hidden="true">
        <path
          d="M9.6 7.7A4.6 4.6 0 0 1 4.3 2.4a4.6 4.6 0 1 0 5.3 5.3Z"
          fill="currentColor"
        />
      </svg>
    )
  }
  if (status === 'dnd') {
    return (
      <svg viewBox="0 0 12 12" width="100%" height="100%" aria-hidden="true">
        <circle cx="6" cy="6" r="5.2" fill="currentColor" />
        <rect x="2.8" y="5" width="6.4" height="2" rx="1" fill="#0B0E12" />
      </svg>
    )
  }
  if (status === 'invisible') {
    return (
      <svg viewBox="0 0 12 12" width="100%" height="100%" aria-hidden="true">
        <circle cx="6" cy="6" r="4.1" fill="#0B0E12" stroke="currentColor" strokeWidth="2.1" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 12 12" width="100%" height="100%" aria-hidden="true">
      <circle cx="6" cy="6" r="5.2" fill="currentColor" />
    </svg>
  )
}

/**
 * Tek avatar sözleşmesi. Görsel yoksa harf fallback'i çalışır; Discord tarzı
 * durum ikonu (yeşil nokta, mobilde yeşil telefon, sarı ay, kırmızı eksi, gri halka) burada üretilir.
 */
export function Avatar({
  src,
  name,
  status,
  device,
  showMobileIndicator = false,
  size = 36,
  shape = 'circle',
  showStatus = false,
  className,
}: AvatarProps) {
  const isMobileOnline = Boolean(showMobileIndicator && status === 'online' && device === 'mobile')
  const badgeSize = size >= 64 ? 22 : size >= 40 ? 16 : 15

  return (
    <span
      className={`avatar avatar--${shape}${showStatus ? ' avatar--status' : ''} ${className ?? ''}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img className="avatar__image" src={src} alt="" aria-hidden="true" />
      ) : (
        <span className="avatar__initial" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
      {showStatus && status && (
        <span
          className={`avatar__status avatar__status--icon status-${status}${isMobileOnline ? ' is-mobile-phone' : ''}`}
          style={{
            width: isMobileOnline ? Math.round(badgeSize * 0.9) : badgeSize,
            height: isMobileOnline ? Math.round(badgeSize * 1.15) : badgeSize,
          }}
          aria-hidden="true"
        >
          <StatusBadgeSvg status={status} isMobileOnline={isMobileOnline} />
        </span>
      )}
    </span>
  )
}
