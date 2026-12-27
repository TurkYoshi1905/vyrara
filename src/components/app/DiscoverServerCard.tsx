import { useI18n } from '@/hooks/useI18n'

export interface DiscoverCardServer {
  id: string
  name: string
  description: string | null
  icon_url: string | null
  banner_url: string | null
  member_count: number
  online_count: number | null
  is_member: boolean
}

interface DiscoverServerCardProps {
  server: DiscoverCardServer
  actionLabel?: string
  actionIcon?: string
  actionDisabled?: boolean
  onAction?: () => void
}

export function DiscoverServerCard({
  server,
  actionLabel,
  actionIcon,
  actionDisabled = false,
  onAction,
}: DiscoverServerCardProps) {
  const { t } = useI18n()

  return (
    <article className="discover-card">
      <div className="discover-card__banner">
        {server.banner_url && <img src={server.banner_url} alt="" loading="lazy" />}
      </div>
      <div className="discover-card__body">
        <div className="discover-card__icon-wrap">
          {server.icon_url ? (
            <img className="discover-card__icon" src={server.icon_url} alt="" loading="lazy" />
          ) : (
            <span className="discover-card__icon discover-card__icon--letter" aria-hidden="true">
              {server.name.trim().charAt(0).toLocaleUpperCase('tr-TR')}
            </span>
          )}
        </div>

        <h3 className="discover-card__name">{server.name}</h3>
        <p className="discover-card__about">{server.description?.trim() || t('explore.noDescription')}</p>

        <p className="discover-card__stats">
          {server.online_count !== null && (
            <span>
              <i className="discover-card__dot is-online" aria-hidden="true" />
              {Number(server.online_count)} {t('explore.online')}
            </span>
          )}
          <span>
            <i className="discover-card__dot" aria-hidden="true" />
            {Number(server.member_count)} {t('explore.members')}
          </span>
        </p>

        <div className="discover-card__footer">
          {server.is_member && (
            <span className="discover-card__joined">
              <i className="fa-solid fa-circle-check" aria-hidden="true" /> {t('explore.joined')}
            </span>
          )}
          {actionLabel && onAction && (
            <button
              type="button"
              className="btn btn--primary discover-card__action"
              disabled={actionDisabled}
              onClick={onAction}
            >
              {actionIcon && <i className={`fa-solid ${actionIcon}`} aria-hidden="true" />}
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
