import type { MemberStatus } from '@/types/workspace'

export interface AvatarProps {
  src?: string | null
  name: string
  status?: MemberStatus
  size?: number
  shape?: 'circle' | 'squircle'
  showStatus?: boolean
  className?: string
}

/**
 * Tek avatar sözleşmesi. Görsel yoksa harf fallback'i çalışır; durum rozeti
 * yalnızca burada üretilir, çağıranlar ekstra nokta basmaz.
 */
export function Avatar({
  src,
  name,
  status,
  size = 36,
  shape = 'circle',
  showStatus = false,
  className,
}: AvatarProps) {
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
        <i className={`avatar__status status-${status}`} aria-hidden="true" />
      )}
    </span>
  )
}
