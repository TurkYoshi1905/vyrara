import { BrandMark } from '@/components/BrandMark'
import type { Server } from '@/types/workspace'

interface ServerRailProps {
  servers: Server[]
  activeServerId: string | null
  onSelect: (serverId: string) => void
  onAdd: () => void
  layout?: 'vertical' | 'horizontal'
}

export function ServerRail({
  servers,
  activeServerId,
  onSelect,
  onAdd,
  layout = 'vertical',
}: ServerRailProps) {
  return (
    <nav className={`server-rail server-rail--${layout}`} aria-label="Sunucular">
      <button
        className="server-rail__brand"
        type="button"
        title="Vyrara"
        aria-label="Vyrara ana sunucusu"
        onClick={() => {
          const first = servers[0]
          if (first) onSelect(first.id)
        }}
      >
        <BrandMark size={26} />
      </button>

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
        title="Sunucu oluştur"
        aria-label="Sunucu oluştur"
        onClick={onAdd}
      >
        <i className="fa-solid fa-plus" aria-hidden="true" />
      </button>
    </nav>
  )
}
