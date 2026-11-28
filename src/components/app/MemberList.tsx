import { statusLabel } from '@/lib/status'
import type { MemberStatus, WorkspaceMember } from '@/types/workspace'

interface MemberListProps {
  members: WorkspaceMember[]
}

const GROUP_LABELS: Record<string, string> = {
  active: 'AKTİF',
  away: 'UZAKTA',
  offline: 'ÇEVRİMDIŞI',
}

function groupOf(status: MemberStatus): keyof typeof GROUP_LABELS {
  if (status === 'online') return 'active'
  if (status === 'idle' || status === 'dnd') return 'away'
  return 'offline'
}

export function MemberList({ members }: MemberListProps) {
  const groups: Record<string, WorkspaceMember[]> = { active: [], away: [], offline: [] }
  for (const member of members) groups[groupOf(member.status)]?.push(member)

  return (
    <aside className="member-list" aria-label="Üyeler">
      <header className="member-list__head">
        <span>ÜYELER</span>
        <span className="member-list__count">{members.length}</span>
      </header>
      <div className="member-list__scroll">
        {(['active', 'away', 'offline'] as const).map((key) => {
          const group = groups[key] ?? []
          if (group.length === 0) return null
          return (
            <section key={key} className="member-group">
              <h3 className="member-group__title">
                {GROUP_LABELS[key]} — {group.length}
              </h3>
              {group.map((member) => (
                <div key={member.id} className="member-row" title={statusLabel(member.status)}>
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
                </div>
              ))}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
