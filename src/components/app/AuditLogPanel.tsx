import { useCallback, useEffect, useMemo, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { errorMessage } from '@/lib/error-message'
import { formatMessageDateTime } from '@/lib/format'
import { loadServerAuditLogs } from '@/lib/server-settings'
import type { AuditLogCategory, ServerAuditLogEntry } from '@/types/server-settings'

const CATEGORY_TABS: Array<{ key: 'all' | AuditLogCategory; labelKey: TranslationKey; icon: string }> = [
  { key: 'all', labelKey: 'audit.catAll', icon: 'fa-list' },
  { key: 'server', labelKey: 'audit.catServer', icon: 'fa-server' },
  { key: 'channel', labelKey: 'audit.catChannel', icon: 'fa-hashtag' },
  { key: 'role', labelKey: 'audit.catRole', icon: 'fa-shield-halved' },
  { key: 'member', labelKey: 'audit.catMember', icon: 'fa-users' },
  { key: 'emoji', labelKey: 'audit.catEmoji', icon: 'fa-face-smile' },
]

const ACTION_META: Record<string, { labelKey: TranslationKey; icon: string; tone: 'neutral' | 'add' | 'danger' }> = {
  'server.update': { labelKey: 'audit.actServerUpdate', icon: 'fa-sliders', tone: 'neutral' },
  'server.icon_update': { labelKey: 'audit.actServerIcon', icon: 'fa-image', tone: 'neutral' },
  'category.create': { labelKey: 'audit.actCategoryCreate', icon: 'fa-folder-plus', tone: 'add' },
  'category.update': { labelKey: 'audit.actCategoryUpdate', icon: 'fa-folder', tone: 'neutral' },
  'category.delete': { labelKey: 'audit.actCategoryDelete', icon: 'fa-folder-minus', tone: 'danger' },
  'channel.create': { labelKey: 'audit.actChannelCreate', icon: 'fa-plus', tone: 'add' },
  'channel.update': { labelKey: 'audit.actChannelUpdate', icon: 'fa-pen', tone: 'neutral' },
  'channel.delete': { labelKey: 'audit.actChannelDelete', icon: 'fa-trash', tone: 'danger' },
  'channel.reorder': { labelKey: 'audit.actChannelReorder', icon: 'fa-arrows-up-down', tone: 'neutral' },
  'role.create': { labelKey: 'audit.actRoleCreate', icon: 'fa-shield-halved', tone: 'add' },
  'role.update': { labelKey: 'audit.actRoleUpdate', icon: 'fa-shield', tone: 'neutral' },
  'role.delete': { labelKey: 'audit.actRoleDelete', icon: 'fa-trash', tone: 'danger' },
  'role.reorder': { labelKey: 'audit.actRoleReorder', icon: 'fa-arrows-up-down', tone: 'neutral' },
  'role.assign': { labelKey: 'audit.actRoleAssign', icon: 'fa-user-tag', tone: 'add' },
  'role.revoke': { labelKey: 'audit.actRoleRevoke', icon: 'fa-user-minus', tone: 'danger' },
  'member.role_update': { labelKey: 'audit.actMemberRole', icon: 'fa-user-gear', tone: 'neutral' },
  'member.kick': { labelKey: 'audit.actMemberKick', icon: 'fa-user-xmark', tone: 'danger' },
  'emoji.create': { labelKey: 'audit.actEmojiCreate', icon: 'fa-face-smile', tone: 'add' },
  'emoji.rename': { labelKey: 'audit.actEmojiRename', icon: 'fa-pen', tone: 'neutral' },
  'emoji.delete': { labelKey: 'audit.actEmojiDelete', icon: 'fa-trash-can', tone: 'danger' },
}

const DETAIL_LABELS: Record<string, TranslationKey> = {
  name: 'audit.detailName',
  previousName: 'audit.detailPreviousName',
  color: 'audit.detailColor',
  kind: 'audit.detailKind',
  role: 'audit.detailRole',
  member: 'audit.detailMember',
  permissionsCount: 'audit.detailPermissions',
  order: 'audit.detailOrder',
}

interface AuditLogPanelProps {
  serverId: string
}

export function AuditLogPanel({ serverId }: AuditLogPanelProps) {
  const { t } = useI18n()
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
      setError(errorMessage(cause, t('audit.loadFailed')))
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
      const actionMeta = ACTION_META[entry.action]
      const actionText = actionMeta ? t(actionMeta.labelKey) : entry.action
      return (
        entry.actor_name.toLocaleLowerCase('tr').includes(q) ||
        (entry.actor_username?.toLocaleLowerCase('tr').includes(q) ?? false) ||
        entry.target_label.toLocaleLowerCase('tr').includes(q) ||
        actionText.toLocaleLowerCase('tr').includes(q)
      )
    })
  }, [entries, category, query, t])

  return (
    <section className="settings-section">
      <div className="audit-head">
        <div>
          <h3>{t('audit.title')}</h3>
          <p className="settings-lead">{t('audit.lead')}</p>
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
          {t('audit.refresh')}
        </button>
      </div>

      <div className="audit-toolbar">
        <div className="audit-filters" role="tablist" aria-label={t('audit.categoriesAria')}>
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
              <span>{t(item.labelKey)}</span>
            </button>
          ))}
        </div>

        <label className="settings-member-search audit-search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('audit.searchPlaceholder')}
            aria-label={t('audit.searchAria')}
          />
          {query && (
            <button
              type="button"
              className="member-search__clear"
              aria-label={t('common.clearSearch')}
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
          <span>{t('audit.loading')}</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="audit-empty">
          <i className="fa-solid fa-clipboard-check" aria-hidden="true" />
          <span>{entries.length === 0 ? t('audit.emptyNone') : t('audit.emptyFiltered')}</span>
        </div>
      ) : (
        <div className="audit-list">
          {filtered.map((entry) => {
            const meta = ACTION_META[entry.action] ?? {
              labelKey: entry.action as TranslationKey,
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
                      <span>{ACTION_META[entry.action] ? t(meta.labelKey) : entry.action}</span>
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
                        <span>{DETAIL_LABELS[key] ? t(DETAIL_LABELS[key]) : key}</span>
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
