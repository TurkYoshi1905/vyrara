import { useEffect, useMemo, useState } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'
import { searchEmojis } from '@/lib/emojis'
import type { EmojiEntry } from '@/lib/emojis'

interface EmojiAutocompleteProps {
  query: string | null
  onSelect: (entry: EmojiEntry) => void
  onClose: () => void
}

export function EmojiAutocomplete({ query, onSelect, onClose }: EmojiAutocompleteProps) {
  const [activeIndex, setActiveIndex] = useState(0)

  const matches = useMemo(() => {
    if (query === null) return []
    return searchEmojis(query, 8)
  }, [query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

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
        if (picked) onSelect(picked)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [query, matches, activeIndex, onSelect, onClose])

  if (query === null || matches.length === 0) return null

  return (
    <div className="emoji-autocomplete" role="listbox" aria-label="Emoji önerileri">
      <div className="emoji-autocomplete__head">
        <span>EMOJI ÖNERİLERİ</span>
        <small>Tab / Enter ile seç</small>
      </div>
      {matches.map((entry, idx) => (
        <button
          key={`${entry.emoji}-${entry.shortcode}`}
          type="button"
          role="option"
          aria-selected={idx === activeIndex}
          className={`emoji-autocomplete__row ${idx === activeIndex ? 'is-active' : ''}`}
          onMouseEnter={() => setActiveIndex(idx)}
          onMouseDown={(event) => {
            event.preventDefault()
            onSelect(entry)
          }}
        >
          <span className="emoji-autocomplete__icon">
            <Twemoji emoji={entry.emoji} size={20} />
          </span>
          <strong className="emoji-autocomplete__code">:{entry.shortcode}:</strong>
          <span className="emoji-autocomplete__name">{entry.trName}</span>
        </button>
      ))}
    </div>
  )
}
