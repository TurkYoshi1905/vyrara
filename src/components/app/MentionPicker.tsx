import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import type { MemberStatus } from '@/types/workspace'

export interface MentionCandidate {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  status: MemberStatus
}

interface MentionPickerProps {
  query: string | null
  candidates: MentionCandidate[]
  onSelect: (username: string) => void
}

export function MentionPicker({ query, candidates, onSelect }: MentionPickerProps) {
  const { t } = useI18n()
  if (query === null) return null

  const normalized = query.toLowerCase()
  const filtered = candidates
    .filter(
      (item) =>
        item.username.toLowerCase().includes(normalized) ||
        item.display_name.toLowerCase().includes(normalized),
    )
    .slice(0, 6)

  if (filtered.length === 0) return null

  return (
    <div className="mention-picker" role="listbox" aria-label={t('mention.title')}>
      <div className="mention-picker__head">{t('mention.members')}</div>
      {filtered.map((member) => (
        <button
          key={member.id}
          type="button"
          className="mention-picker__item"
          role="option"
          onMouseDown={(event) => {
            event.preventDefault()
            onSelect(member.username)
          }}
        >
          <Avatar
            src={member.avatar_url}
            name={member.display_name}
            status={member.status}
            showStatus
            size={26}
          />
          <span className="mention-picker__names">
            <strong>{member.display_name}</strong>
            <small>@{member.username}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
