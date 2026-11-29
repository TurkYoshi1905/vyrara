import { useState } from 'react'
import { useI18n } from '@/hooks/useI18n'
import { statusLabel } from '@/lib/status'
import type { MemberStatus, WorkspaceMember } from '@/types/workspace'

interface MemberListProps {
  members: WorkspaceMember[]
  onOpenProfile: (member: WorkspaceMember) => void
}

const GROUP_KEYS = ['active', 'away', 'offline'] as const
type GroupKey = (typeof GROUP_KEYS)[number]

const GROUP_LABELS: Record<GroupKey, string> = {
  active: 'AKTİF',
  away: 'UZAKTA',
  offline: 'ÇEVRİMDIŞI',
}

function groupOf(status: MemberStatus): GroupKey {
  if (status === 'online') return 'active'
  if (status === 'idle' || status === 'dnd') return 'away'
  return 'offline'
}

export function MemberList({ members, onOpenProfile }: MemberListProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')

  const normalized = query.trim().toLocaleLowerCase('tr')
  const visible = normalized
    ? members.filter(
        (member) =>
          member.display_name.toLocaleLowerCase('tr').includes(normalized) ||
          member.username.toLocaleLowerCase('tr').includes(normalized),
      )
    : members

  const groups: Record<GroupKey, WorkspaceMember[]> = { active: [], away: [], offline: [] }
  for (const member of visible) groups[groupOf(member.status)]?.push(member)

  return (
    <aside className="member-list" aria-label={t('shell.members')}>
      <header className="member-list__head">
        <span>{t('shell.members').toUpperCase()}</span>
        <span className="member-list__count">{members.length}</span>
      </header>

      <label className="member-search">
        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('shell.memberSearch')}
          aria-label={t('shell.memberSearch')}
        />
      </label>

      <div className="member-list__scroll">
        {GROUP_KEYS.map((key) => {
          const group = groups[key]
          if (group.length === 0) return null
          return (
            <section key={key} className="member-group">
              <h3 className="member-group__title">
                {GROUP_LABELS[key]} — {group.length}
              </h3>
              {group.map((member) => (
                <button
                  key={member.id}
                  className="member-row"
                  type="button"
                  title={statusLabel(member.status)}
                  onClick={() => onOpenProfile(member)}
                >
                  <span className={`member-row__avatar status-${member.status}`}>
                    {member.display_name.slice(0, 1).toUpperCase()}
                    <i
                      className={`fa-solid fa-circle member-row__dot status-${member.status}`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="member-row__names">
                    <strong>{member.display_name}</strong>
                    <small>@{member.username}</small>
                  </span>
                </button>
              ))}
            </section>
          )
        })}
        {visible.length === 0 && <p className="settings-footnote">{t('shell.noMembers')}</p>}
      </div>
    </aside>
  )
}
