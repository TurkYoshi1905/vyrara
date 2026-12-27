import { useCallback, useEffect, useMemo, useState } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'
import { useI18n } from '@/hooks/useI18n'
import { CustomEmojiGlyph } from '@/components/app/MessageReactions'
import { searchEmojis } from '@/lib/emojis'
import type { EmojiEntry } from '@/lib/emojis'
import type { CustomEmoji } from '@/types/custom-emoji'

type AutocompleteMatch =
  | { kind: 'unicode'; entry: EmojiEntry }
  | { kind: 'custom'; emoji: CustomEmoji }

interface EmojiAutocompleteProps {
  query: string | null
  onSelect: (entry: EmojiEntry) => void
  onSelectCustom?: (emoji: CustomEmoji) => void
  customEmojis?: CustomEmoji[]
  onClose: () => void
}

export function EmojiAutocomplete({
  query,
  onSelect,
  onSelectCustom,
  customEmojis = [],
  onClose,
}: EmojiAutocompleteProps) {
  const { t } = useI18n()
  const [activeIndex, setActiveIndex] = useState(0)

  const matches = useMemo<AutocompleteMatch[]>(() => {
    if (query === null) return []
    const q = query.trim().toLowerCase()
    const custom: AutocompleteMatch[] = customEmojis
      .filter((emoji) => !q || emoji.name.includes(q))
      .slice(0, 4)
      .map((emoji) => ({ kind: 'custom', emoji }))
    const unicode: AutocompleteMatch[] = searchEmojis(query, 8).map((entry) => ({
      kind: 'unicode',
      entry,
    }))
    return [...custom, ...unicode].slice(0, 8)
  }, [query, customEmojis])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const pick = useCallback(
    (match: AutocompleteMatch) => {
      if (match.kind === 'custom') {
        onSelectCustom?.(match.emoji)
      } else {
        onSelect(match.entry)
      }
    },
    [onSelect, onSelectCustom],
  )

  useEffect(() => {
    if (query === null || matches.length === 0) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((i) => (i + 1) % matches.length)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((i) => (i - 1 + matches.length) % matches.length)
      } else if (event.key === 'Tab' || event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        const picked = matches[activeIndex] ?? matches[0]
        if (picked) pick(picked)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [query, matches, activeIndex, pick, onClose])

  if (query === null || matches.length === 0) return null

  return (
    <div className="emoji-autocomplete" role="listbox" aria-label={t('emojiAuto.listAria')}>
      <div className="emoji-autocomplete__head">
        <span>{t('emojiAuto.head')}</span>
        <small>{t('emojiAuto.hint')}</small>
      </div>
      {matches.map((match, idx) => (
        <button
          key={match.kind === 'custom' ? `c:${match.emoji.id}` : `u:${match.entry.emoji}-${match.entry.shortcode}`}
          type="button"
          role="option"
          aria-selected={idx === activeIndex}
          className={`emoji-autocomplete__row ${idx === activeIndex ? 'is-active' : ''}`}
          onMouseEnter={() => setActiveIndex(idx)}
          onMouseDown={(event) => {
            event.preventDefault()
            pick(match)
          }}
        >
          <span className="emoji-autocomplete__icon">
            {match.kind === 'custom' ? (
              <CustomEmojiGlyph emoji={match.emoji} size={20} withTooltip={false} />
            ) : (
              <Twemoji emoji={match.entry.emoji} size={20} />
            )}
          </span>
          <strong className="emoji-autocomplete__code">
            {match.kind === 'custom' ? `:${match.emoji.name}:` : `:${match.entry.shortcode}:`}
          </strong>
          <span className="emoji-autocomplete__name">
            {match.kind === 'custom' ? t('emojiAuto.serverEmoji') : match.entry.trName}
          </span>
        </button>
      ))}
    </div>
  )
}
