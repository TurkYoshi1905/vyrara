import { useEffect } from 'react'

const GROUPS: Array<{ label: string; items: string[] }> = [
  {
    label: 'Sık kullanılan',
    items: ['😀', '😂', '😍', '🤔', '😎', '🥳', '😴', '🤝', '👍', '👎', '👏', '🙌'],
  },
  {
    label: 'Tepkiler',
    items: ['🔥', '⚡', '💚', '💙', '✨', '🎯', '🚀', '💡', '👀', '🎉', '✅', '❌'],
  },
  {
    label: 'İşaretler',
    items: ['❤️', '☕', '🎧', '🧠', '🛠️', '📌', '📎', '⌨️', '🌙', '☀️', '⚠️', '🤖'],
  },
]

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  onClose: () => void
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="emoji-picker" role="dialog" aria-label="Emoji seç">
      <header className="emoji-picker__head">
        <span>Emoji seç</span>
        <button type="button" onClick={onClose} aria-label="Emoji seçiciyi kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>
      {GROUPS.map((group) => (
        <section key={group.label} className="emoji-picker__group">
          <h4>{group.label}</h4>
          <div className="emoji-picker__grid">
            {group.items.map((emoji) => (
              <button
                key={emoji}
                type="button"
                title={emoji}
                aria-label={`${emoji} ekle`}
                onClick={() => onSelect(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
