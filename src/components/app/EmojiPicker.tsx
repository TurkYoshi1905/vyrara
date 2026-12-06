import { useEffect, useMemo, useRef, useState } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'
import { EMOJI_CATEGORIES, searchEmojis } from '@/lib/emojis'

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  onClose: () => void
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [activeCat, setActiveCat] = useState<string>('frequent')
  const [query, setQuery] = useState('')

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (rootRef.current?.contains(target)) return
      if (target.closest('[data-picker-trigger="emoji"]')) return
      onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [onClose])

  const filteredItems = useMemo(() => {
    if (query.trim()) return searchEmojis(query, 64)
    return EMOJI_CATEGORIES.find((c) => c.id === activeCat)?.items ?? EMOJI_CATEGORIES[0].items
  }, [activeCat, query])

  return (
    <div ref={rootRef} className="emoji-picker" role="dialog" aria-label="Emoji seç">
      <div className="emoji-picker__search-row">
        <label className="emoji-picker__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Emoji veya :kısa_ad ara..."
            aria-label="Emoji ara"
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="gif-picker__clear"
              aria-label="Aramayı temizle"
              onClick={() => setQuery('')}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          )}
        </label>
        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Emoji seçiciyi kapat"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      {!query.trim() && (
        <div className="emoji-picker__tabs" role="tablist" aria-label="Emoji kategorileri">
          {EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCat === cat.id}
              className={`emoji-picker__tab ${activeCat === cat.id ? 'is-active' : ''}`}
              title={cat.label}
              onClick={() => setActiveCat(cat.id)}
            >
              <i className={`fa-solid ${cat.icon}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="emoji-picker__body">
        {filteredItems.length === 0 ? (
          <div className="emoji-picker__empty">Eşleşen emoji bulunamadı.</div>
        ) : (
          <div className="emoji-picker__grid">
            {filteredItems.map((item) => (
              <button
                key={`${item.emoji}-${item.shortcode}`}
                type="button"
                className="emoji-picker__item"
                title={`:${item.shortcode}: — ${item.trName}`}
                aria-label={`${item.trName} ekle`}
                onClick={() => onSelect(item.emoji)}
              >
                <Twemoji emoji={item.emoji} size={22} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
