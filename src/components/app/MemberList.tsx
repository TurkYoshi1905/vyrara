import { useState } from 'react'
import { useI18n } from '@/hooks/useI18n'
import { statusIcon, statusLabel } from '@/lib/status'
import type { MemberStatus, WorkspaceMember } from '@/types/workspace'

interface MemberListProps {
  members: WorkspaceMember[]
  onOpenProfile: (member: WorkspaceMember) => void
}

const GROUP_KEYS = ['online', 'idle', 'dnd', 'invisible'] as const
type GroupKey = (typeof GROUP_KEYS)[number]
type GroupIcon = 'fa-circle' | 'fa-circle-half-stroke' | 'fa-circle-minus'

// Kai: sözlüğe status.groupOnline / groupIdle / groupDnd / groupInvisible
// anahtarları gelince bu düz metin eşlemesi t('...') çağrılarına döner.
const GROUP_LABELS: Record<GroupKey, { tr: string; en: string }> = {
  online: { tr: 'ÇEVRİMİÇİ', en: 'ONLINE' },
  idle: { tr: 'BOŞTA', en: 'IDLE' },
  dnd: { tr: 'RAHATSIZ ETME', en: 'DO NOT DISTURB' },
  invisible: { tr: 'GÖRÜNMEZ', en: 'INVISIBLE' },
}

const GROUP_ICONS: Record<GroupKey, GroupIcon> = {
  online: 'fa-circle',
  idle: 'fa-circle-half-stroke',
  dnd: 'fa-circle-minus',
  invisible: 'fa-circle',
}

function groupOf(status: MemberStatus): GroupKey {
  return status
}

export function MemberList({ members, onOpenProfile }: MemberListProps) {
  const { t, language } = useI18n()
  const [query, setQuery] = useState('')

  const normalized = query.trim().toLocaleLowerCase('tr')
  const visible = normalized
    ? members.filter(
        (member) =>
          member.display_name.toLocaleLowerCase('tr').includes(normalized) ||
          member.username.toLocaleLowerCase('tr').includes(normalized),
      )
    : members

  const groups: Record<GroupKey, WorkspaceMember[]> = {
    online: [],
    idle: [],
    dnd: [],
    invisible: [],
  }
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
            <section key={key} className={`member-group member-group--${key}`}>
              <h3 className="member-group__title">
                <i
                  className={`fa-solid ${GROUP_ICONS[key]} member-group__icon status-${key}`}
                  aria-hidden="true"
                />
                <span>{GROUP_LABELS[key][language]}</span>
                <span className="member-group__count">{group.length}</span>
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
                      className={`fa-solid ${statusIcon(
                        member.status,
                      )} member-row__dot status-${member.status}`}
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
