import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import type { Server } from '@/types/workspace'

interface ServerRailProps {
  servers: Server[]
  activeServerId: string | null
  onSelect: (serverId: string) => void
  onAdd: () => void
  onHome: () => void
  layout?: 'vertical' | 'horizontal'
  homeActive?: boolean
  showDmLabel?: boolean
}

export function ServerRail({
  servers,
  activeServerId,
  onSelect,
  onAdd,
  onHome,
  layout = 'vertical',
  homeActive = false,
  showDmLabel = false,
}: ServerRailProps) {
  const { t } = useI18n()
  const homeLabel = homeActive ? t('dm.title') : t('dm.serverHome')

  return (
    <nav className={`server-rail server-rail--${layout}`} aria-label={t('dm.servers')}>
      <button
        className={`server-rail__brand${homeActive ? ' is-active' : ''}`}
        type="button"
        title={`Vyrara · ${homeLabel}`}
        aria-label={homeLabel}
        aria-current={homeActive ? 'true' : undefined}
        onClick={onHome}
      >
        <BrandMark size={26} />
      </button>

      {showDmLabel && (
        <span className="server-rail__dm-label" aria-hidden="true">
          DM
        </span>
      )}

      <span className="server-rail__divider" aria-hidden="true" />

      <div className="server-rail__list">
        {servers.map((server) => (
          <button
            key={server.id}
            className={`server-rail__item ${server.id === activeServerId ? 'is-active' : ''}`}
            type="button"
            title={server.description ?? server.name}
            aria-label={server.name}
            aria-current={server.id === activeServerId ? 'true' : undefined}
            onClick={() => onSelect(server.id)}
          >
            {server.icon_url ? (
              <img src={server.icon_url} alt="" />
            ) : (
              <span>{server.name.trim().slice(0, 1).toUpperCase()}</span>
            )}
          </button>
        ))}
      </div>

      <button
        className="server-rail__add"
        type="button"
        title={t('dm.createServer')}
        aria-label={t('dm.createServer')}
        onClick={onAdd}
      >
        <i className="fa-solid fa-plus" aria-hidden="true" />
      </button>
    </nav>
  )
}
