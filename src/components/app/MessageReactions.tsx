import { memo, useState } from 'react'
import type { MouseEvent } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'
import { EmojiTooltip } from '@/components/ui/EmojiTooltip'
import { useI18n } from '@/hooks/useI18n'
import type { CustomEmoji, ReactionGroup, ReactionSelection } from '@/types/custom-emoji'

export const QUICK_REACTION_EMOJIS = ['❤️', '👍', '😂', '🤯', '🔥', '🥳'] as const

/** Özel emojiyi tooltip'li ve kırık-görsel korumalı basar. */
export function CustomEmojiGlyph({
  emoji,
  size = 18,
  withTooltip = true,
}: {
  emoji: CustomEmoji
  size?: number
  withTooltip?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const glyph = failed ? (
    <span className="custom-emoji-fallback">:{emoji.name}:</span>
  ) : (
    <img
      className="custom-emoji-img"
      src={emoji.image_url}
      alt={`:${emoji.name}:`}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )

  if (!withTooltip) return glyph

  return (
    <EmojiTooltip
      content={
        <span className="emoji-tooltip__body">
          <img
            className="custom-emoji-img emoji-tooltip__preview"
            src={emoji.image_url}
            alt=""
            width={36}
            height={36}
            loading="lazy"
            draggable={false}
            onError={() => setFailed(true)}
          />
          <span className="emoji-tooltip__name">:{emoji.name}:</span>
        </span>
      }
    >
      {glyph}
    </EmojiTooltip>
  )
}

function reactionSummary(
  userIds: string[],
  resolveUserName: (userId: string) => string,
  label: string,
  t: (key: 'reactions.reacted' | 'reactions.andMore') => string,
): string {
  const names = userIds.slice(0, 2).map(resolveUserName)
  const extra = userIds.length - names.length
  const prefix =
    extra > 0
      ? `${names.join(', ')} ${t('reactions.andMore').replace('{extra}', String(extra))}`
      : names.join(', ')
  return t('reactions.reacted').replace('{names}', prefix).replace('{label}', label)
}

interface ReactionPillsProps {
  groups: ReactionGroup[]
  currentUserId: string | null
  resolveCustomEmoji: (emojiId: string) => CustomEmoji | null
  resolveUserName: (userId: string) => string
  onToggle: (selection: ReactionSelection) => void
}

export const ReactionPills = memo(function ReactionPills({
  groups,
  currentUserId,
  resolveCustomEmoji,
  resolveUserName,
  onToggle,
}: ReactionPillsProps) {
  const { t } = useI18n()
  if (groups.length === 0) return null

  return (
    <div className="reaction-pills" aria-label={t('reactions.label')}>
      {groups.map((group) => {
        const selection: ReactionSelection = group.customEmojiId
          ? { kind: 'custom', customEmojiId: group.customEmojiId }
          : { kind: 'unicode', emoji: group.emoji ?? '' }
        const custom = group.customEmojiId ? resolveCustomEmoji(group.customEmojiId) : null
        const label = custom ? `:${custom.name}:` : group.emoji
        const mine = currentUserId !== null && group.userIds.includes(currentUserId)
        const summary = reactionSummary(group.userIds, resolveUserName, label ?? '', t)

        return (
          <EmojiTooltip
            key={group.key}
            content={
              <span className="emoji-tooltip__body">
                {custom ? (
                  <CustomEmojiGlyph emoji={custom} size={36} withTooltip={false} />
                ) : (
                  <Twemoji emoji={group.emoji ?? ''} size={28} />
                )}
                <span className="emoji-tooltip__name">{label}</span>
                <span className="emoji-tooltip__summary">{summary}</span>
              </span>
            }
          >
            <button
              type="button"
              className={`reaction-pill ${mine ? 'is-active' : ''}`}
              aria-pressed={mine}
              aria-label={t('reactions.pillAria')
              .replace('{label}', label ?? '')
              .replace('{n}', String(group.userIds.length))}
              onClick={() => onToggle(selection)}
            >
              {custom ? (
                <CustomEmojiGlyph emoji={custom} size={16} withTooltip={false} />
              ) : (
                <Twemoji emoji={group.emoji ?? ''} size={16} />
              )}
              <span>{group.userIds.length}</span>
            </button>
          </EmojiTooltip>
        )
      })}
    </div>
  )
})

interface ReactionQuickBarProps {
  onQuickToggle: (emoji: string, event: MouseEvent<HTMLButtonElement>) => void
  onOpenPicker: (event: MouseEvent<HTMLButtonElement>) => void
}

export function ReactionQuickBar({ onQuickToggle, onOpenPicker }: ReactionQuickBarProps) {
  const { t } = useI18n()
  return (
    <span className="reaction-quickbar" role="toolbar" aria-label={t('reactions.quick')}>
      {QUICK_REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className="reaction-quickbar__btn"
          aria-label={t('reactions.addReaction').replace('{emoji}', emoji)}
          onClick={(event) => onQuickToggle(emoji, event)}
        >
          <Twemoji emoji={emoji} size={18} />
        </button>
      ))}
      <button
        type="button"
        data-reaction-picker-trigger="1"
        className="reaction-quickbar__btn reaction-quickbar__add"
        aria-label={t('reactions.add')}
        onClick={onOpenPicker}
      >
        <i className="fa-regular fa-face-smile" aria-hidden="true" />
        <i className="fa-solid fa-plus reaction-quickbar__plus" aria-hidden="true" />
      </button>
    </span>
  )
}
