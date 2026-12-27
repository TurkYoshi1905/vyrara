import { useMemo, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import { primaryRoleByUser } from '@/lib/roles'
import { statusLabel } from '@/lib/status'
import type { TranslationKey } from '@/i18n'
import type { CustomRole, ServerMemberRole } from '@/types/server-settings'
import type { MemberStatus, WorkspaceMember } from '@/types/workspace'

interface MemberListProps {
  members: WorkspaceMember[]
  roles?: CustomRole[]
  memberRoles?: ServerMemberRole[]
  onOpenProfile: (member: WorkspaceMember) => void
}

const GROUP_KEYS = ['online', 'idle', 'dnd', 'invisible'] as const
type GroupKey = (typeof GROUP_KEYS)[number]
type GroupIcon = 'fa-circle' | 'fa-moon' | 'fa-circle-minus' | 'fa-circle-dot'

const GROUP_LABEL_KEYS: Record<GroupKey, TranslationKey> = {
  online: 'status.groupOnline',
  idle: 'status.groupIdle',
  dnd: 'status.groupDnd',
  invisible: 'status.groupInvisible',
}

const GROUP_ICONS: Record<GroupKey, GroupIcon> = {
  online: 'fa-circle',
  idle: 'fa-moon',
  dnd: 'fa-circle-minus',
  invisible: 'fa-circle-dot',
}

function groupOf(status: MemberStatus): GroupKey {
  return status
}

export function MemberList({
  members,
  roles = [],
  memberRoles = [],
  onOpenProfile,
}: MemberListProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')

  // Birincil rol (en yüksek position) tek geçişte; satır başına filtreleme yok.
  const primaryRoles = useMemo(() => primaryRoleByUser(roles, memberRoles), [roles, memberRoles])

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
  for (const key of GROUP_KEYS) {
    groups[key].sort((a, b) => a.display_name.localeCompare(b.display_name, 'tr'))
  }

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
                <span>{t(GROUP_LABEL_KEYS[key])}</span>
                <span className="member-group__count">{group.length}</span>
              </h3>
              {group.map((member) => {
                const primaryRole = primaryRoles.get(member.id)
                return (
                  <button
                    key={member.id}
                    className={`member-row ${member.status === 'invisible' ? 'is-offline' : ''}`}
                    type="button"
                    title={`${member.display_name} (@${member.username}) · ${statusLabel(member.status, t)}`}
                    onClick={() => onOpenProfile(member)}
                  >
                    <Avatar
                      className={`member-row__avatar status-${member.status}`}
                      src={member.avatar_url}
                      name={member.display_name}
                      status={member.status}
                      device={member.last_device}
                      showMobileIndicator
                      showStatus
                      size={32}
                    />
                    <span className="member-row__names">
                      <strong style={primaryRole ? { color: primaryRole.color } : undefined}>
                        {member.display_name}
                      </strong>
                      <small>
                        @{member.username}
                        {primaryRole && (
                          <span
                            className="member-row__role-tag"
                            style={{ color: primaryRole.color }}
                          >
                            {' '}
                            · {primaryRole.name}
                          </span>
                        )}
                      </small>
                    </span>
                  </button>
                )
              })}
            </section>
          )
        })}
        {visible.length === 0 && <p className="settings-footnote">{t('shell.noMembers')}</p>}
      </div>
    </aside>
  )
}
