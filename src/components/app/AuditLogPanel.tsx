import { useCallback, useEffect, useMemo, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { errorMessage } from '@/lib/error-message'
import { formatMessageDateTime } from '@/lib/format'
import { loadServerAuditLogs } from '@/lib/server-settings'
import type { AuditLogCategory, ServerAuditLogEntry } from '@/types/server-settings'

const CATEGORY_TABS: Array<{ key: 'all' | AuditLogCategory; label: string; icon: string }> = [
  { key: 'all', label: 'Tümü', icon: 'fa-list' },
  { key: 'server', label: 'Sunucu', icon: 'fa-server' },
  { key: 'channel', label: 'Kanallar', icon: 'fa-hashtag' },
  { key: 'role', label: 'Roller', icon: 'fa-shield-halved' },
  { key: 'member', label: 'Üyeler', icon: 'fa-users' },
  { key: 'emoji', label: 'İfadeler', icon: 'fa-face-smile' },
]

const ACTION_META: Record<string, { label: string; icon: string; tone: 'neutral' | 'add' | 'danger' }> = {
  'server.update': { label: 'sunucu bilgilerini güncelledi', icon: 'fa-sliders', tone: 'neutral' },
  'server.icon_update': { label: 'sunucu ikonunu güncelledi', icon: 'fa-image', tone: 'neutral' },
  'category.create': { label: 'yeni kategori oluşturdu', icon: 'fa-folder-plus', tone: 'add' },
  'category.update': { label: 'kategoriyi güncelledi', icon: 'fa-folder', tone: 'neutral' },
  'category.delete': { label: 'kategoriyi sildi', icon: 'fa-folder-minus', tone: 'danger' },
  'channel.create': { label: 'yeni kanal açtı', icon: 'fa-plus', tone: 'add' },
  'channel.update': { label: 'kanalı düzenledi', icon: 'fa-pen', tone: 'neutral' },
  'channel.delete': { label: 'kanalı sildi', icon: 'fa-trash', tone: 'danger' },
  'channel.reorder': { label: 'kanal sırasını değiştirdi', icon: 'fa-arrows-up-down', tone: 'neutral' },
  'role.create': { label: 'yeni rol oluşturdu', icon: 'fa-shield-halved', tone: 'add' },
  'role.update': { label: 'rolü ve yetkilerini güncelledi', icon: 'fa-shield', tone: 'neutral' },
  'role.delete': { label: 'rolü sildi', icon: 'fa-trash', tone: 'danger' },
  'role.reorder': { label: 'rol sırasını değiştirdi', icon: 'fa-arrows-up-down', tone: 'neutral' },
  'role.assign': { label: 'üyeye rol verdi', icon: 'fa-user-tag', tone: 'add' },
  'role.revoke': { label: 'üyeden rol aldı', icon: 'fa-user-minus', tone: 'danger' },
  'member.role_update': { label: 'üye yetkisini değiştirdi', icon: 'fa-user-gear', tone: 'neutral' },
  'member.kick': { label: 'üyeyi sunucudan çıkardı', icon: 'fa-user-xmark', tone: 'danger' },
  'emoji.create': { label: 'özel emoji ekledi', icon: 'fa-face-smile', tone: 'add' },
  'emoji.rename': { label: 'özel emoji adını değiştirdi', icon: 'fa-pen', tone: 'neutral' },
  'emoji.delete': { label: 'özel emoji sildi', icon: 'fa-trash-can', tone: 'danger' },
}

const DETAIL_LABELS: Record<string, string> = {
  name: 'Ad',
  previousName: 'Önceki ad',
  color: 'Renk',
  kind: 'Tür',
  role: 'Rol',
  member: 'Üye',
  permissionsCount: 'Yetki sayısı',
  order: 'Yeni sıra',
}

interface AuditLogPanelProps {
  serverId: string
}

export function AuditLogPanel({ serverId }: AuditLogPanelProps) {
  const [entries, setEntries] = useState<ServerAuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<'all' | AuditLogCategory>('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await loadServerAuditLogs(serverId)
      setEntries(data)
    } catch (cause) {
      setError(errorMessage(cause, 'Denetim kaydı yüklenemedi.'))
    } finally {
      setLoading(false)
    }
  }, [serverId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr')
    return entries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false
      if (!q) return true
      const actionText = ACTION_META[entry.action]?.label ?? entry.action
      return (
        entry.actor_name.toLocaleLowerCase('tr').includes(q) ||
        (entry.actor_username?.toLocaleLowerCase('tr').includes(q) ?? false) ||
        entry.target_label.toLocaleLowerCase('tr').includes(q) ||
        actionText.toLocaleLowerCase('tr').includes(q)
      )
    })
  }, [entries, category, query])

  return (
    <section className="settings-section">
      <div className="audit-head">
        <div>
          <h3>Denetim Kaydı</h3>
          <p className="settings-lead">
            Sunucuda yapılan sunucu, kanal, rol ve üye değişiklikleri kronolojik olarak burada
            saklanır. Kayıtlar silinemez veya değiştirilemez.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--ghost"
          disabled={loading}
          onClick={() => void refresh()}
        >
          <i
            className={loading ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-arrows-rotate'}
            aria-hidden="true"
          />{' '}
          Yenile
        </button>
      </div>

      <div className="audit-toolbar">
        <div className="audit-filters" role="tablist" aria-label="Denetim kaydı kategorileri">
          {CATEGORY_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={category === item.key}
              className={`audit-filter ${category === item.key ? 'is-active' : ''}`}
              onClick={() => setCategory(item.key)}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <label className="settings-member-search audit-search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Üye, hedef veya işlem ara..."
            aria-label="Denetim kaydında ara"
          />
          {query && (
            <button
              type="button"
              className="member-search__clear"
              aria-label="Aramayı temizle"
              onClick={() => setQuery('')}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      {error && (
        <div className="settings-notice settings-notice--error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="audit-empty">
          <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
          <span>Denetim kayıtları yükleniyor...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="audit-empty">
          <i className="fa-solid fa-clipboard-check" aria-hidden="true" />
          <span>
            {entries.length === 0
              ? 'Henüz kaydedilmiş bir yönetim işlemi yok.'
              : 'Seçili filtre veya aramayla eşleşen kayıt bulunamadı.'}
          </span>
        </div>
      ) : (
        <div className="audit-list">
          {filtered.map((entry) => {
            const meta = ACTION_META[entry.action] ?? {
              label: entry.action,
              icon: 'fa-circle-info',
              tone: 'neutral' as const,
            }
            const detailPairs = Object.entries(entry.details ?? {}).filter(
              ([, value]) => value !== null && value !== undefined && value !== '',
            )
            const isExpanded = expandedId === entry.id

            return (
              <article
                key={entry.id}
                className={`audit-row ${isExpanded ? 'is-expanded' : ''}`}
              >
                <button
                  type="button"
                  className="audit-row__main"
                  onClick={() =>
                    setExpandedId((curr) =>
                      curr === entry.id ? null : detailPairs.length > 0 ? entry.id : null,
                    )
                  }
                >
                  <span className={`audit-row__badge is-${meta.tone}`}>
                    <i className={`fa-solid ${meta.icon}`} aria-hidden="true" />
                  </span>
                  <Avatar
                    src={entry.actor_avatar}
                    name={entry.actor_name}
                    size={30}
                  />
                  <div className="audit-row__body">
                    <div className="audit-row__summary">
                      <strong>{entry.actor_name}</strong>
                      <span>{meta.label}</span>
                      {entry.target_label && (
                        <code className="audit-row__target">{entry.target_label}</code>
                      )}
                    </div>
                    <time className="audit-row__time" dateTime={entry.created_at}>
                      {formatMessageDateTime(entry.created_at)}
                    </time>
                  </div>
                  {detailPairs.length > 0 && (
                    <span className="audit-row__chevron" aria-hidden="true">
                      <i
                        className={`fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`}
                      />
                    </span>
                  )}
                </button>

                {isExpanded && detailPairs.length > 0 && (
                  <div className="audit-row__details">
                    {detailPairs.map(([key, value]) => (
                      <div key={key} className="audit-detail">
                        <span>{DETAIL_LABELS[key] ?? key}</span>
                        <strong>
                          {Array.isArray(value) ? value.join(' → ') : String(value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
