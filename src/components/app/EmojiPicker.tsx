import { useEffect, useMemo, useRef, useState } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'

interface EmojiItem {
  emoji: string
  keywords: string
}

interface EmojiCategory {
  id: string
  label: string
  icon: string
  items: EmojiItem[]
}

const CATEGORIES: EmojiCategory[] = [
  {
    id: 'frequent',
    label: 'Sık',
    icon: 'fa-clock',
    items: [
      { emoji: '😀', keywords: 'gülümse mutlu happy smile' },
      { emoji: '😂', keywords: 'kahkaha gülme lol laugh' },
      { emoji: '🤣', keywords: 'yerlere yatma kahkaha rofl' },
      { emoji: '😍', keywords: 'aşk kalp göz love heart' },
      { emoji: '😎', keywords: 'havalı gözlük cool' },
      { emoji: '🤔', keywords: 'düşünme hmm think' },
      { emoji: '🥳', keywords: 'parti kutlama party' },
      { emoji: '🔥', keywords: 'ateş harika fire lit' },
      { emoji: '❤️', keywords: 'kalp sevgi heart red' },
      { emoji: '👍', keywords: 'onay beğen ok thumbs up' },
      { emoji: '🙌', keywords: 'bravo alkış kutla' },
      { emoji: '✨', keywords: 'parıltı yıldız sparkles' },
    ],
  },
  {
    id: 'faces',
    label: 'Yüzler',
    icon: 'fa-face-smile',
    items: [
      { emoji: '😊', keywords: 'mutlu gülümse blush' },
      { emoji: '😁', keywords: 'sırıtma grin' },
      { emoji: '😉', keywords: 'göz kırpma wink' },
      { emoji: '🥰', keywords: 'sevgi aşk kalpli' },
      { emoji: '🤩', keywords: 'yıldız göz hayran star' },
      { emoji: '😏', keywords: 'sinsi bakış smirk' },
      { emoji: '😅', keywords: 'terleme gülme sweat' },
      { emoji: '😭', keywords: 'ağlama üzgün cry' },
      { emoji: '😤', keywords: 'sinirli öfke hmph' },
      { emoji: '😡', keywords: 'kızgın öfkeli angry' },
      { emoji: '🤯', keywords: 'beyin patlaması şok mind blown' },
      { emoji: '😱', keywords: 'korku şaşkın scream' },
      { emoji: '😴', keywords: 'uyku yorgun sleep' },
      { emoji: '🫠', keywords: 'erime melt' },
      { emoji: '🫡', keywords: 'selam asker salute' },
      { emoji: '🤝', keywords: 'el sıkışma anlaşma handshake' },
      { emoji: '👏', keywords: 'alkış tebrik clap' },
      { emoji: '🙏', keywords: 'lütfen teşekkür dua please thanks' },
      { emoji: '👎', keywords: 'beğenme hayır thumbs down' },
      { emoji: '✌️', keywords: 'zafer barış peace' },
    ],
  },
  {
    id: 'reactions',
    label: 'Tepki',
    icon: 'fa-bolt',
    items: [
      { emoji: '⚡', keywords: 'şimşek enerji hız bolt' },
      { emoji: '🚀', keywords: 'roket fırlat rocket launch' },
      { emoji: '🎯', keywords: 'hedef isabet target' },
      { emoji: '🎉', keywords: 'konfeti kutlama tada' },
      { emoji: '💯', keywords: 'yüzde yüz tam puan 100' },
      { emoji: '👀', keywords: 'gözler bak eyes' },
      { emoji: '💡', keywords: 'fikir ampul idea' },
      { emoji: '🧠', keywords: 'beyin zeka brain' },
      { emoji: '💚', keywords: 'yeşil kalp green heart' },
      { emoji: '💙', keywords: 'mavi kalp blue heart' },
      { emoji: '💜', keywords: 'mor kalp purple heart' },
      { emoji: '🖤', keywords: 'siyah kalp black heart' },
      { emoji: '✅', keywords: 'onay tamam check' },
      { emoji: '❌', keywords: 'çarpı hayır iptal cross' },
      { emoji: '⚠️', keywords: 'uyarı dikkat warning' },
      { emoji: '🏆', keywords: 'kupa şampiyon trophy' },
    ],
  },
  {
    id: 'objects',
    label: 'Nesne',
    icon: 'fa-gamepad',
    items: [
      { emoji: '🎮', keywords: 'oyun kolu gaming game' },
      { emoji: '🎧', keywords: 'kulaklık müzik headphones' },
      { emoji: '💻', keywords: 'bilgisayar kod laptop' },
      { emoji: '⌨️', keywords: 'klavye yazma keyboard' },
      { emoji: '🛠️', keywords: 'araç ayar tamir tools' },
      { emoji: '📌', keywords: 'sabitle raptiye pin' },
      { emoji: '📎', keywords: 'ataç dosya ek clip' },
      { emoji: '☕', keywords: 'kahve çay mola coffee' },
      { emoji: '🍕', keywords: 'pizza yemek food' },
      { emoji: '🎵', keywords: 'müzik nota music' },
      { emoji: '🌙', keywords: 'ay gece boşta moon' },
      { emoji: '☀️', keywords: 'güneş gündüz sun' },
      { emoji: '🤖', keywords: 'robot bot ai' },
      { emoji: '📷', keywords: 'kamera fotoğraf camera' },
      { emoji: '🔒', keywords: 'kilit güvenlik lock' },
      { emoji: '📣', keywords: 'duyuru megafon announce' },
    ],
  },
  {
    id: 'flags',
    label: 'Bayrak',
    icon: 'fa-flag',
    items: [
      { emoji: '🇹🇷', keywords: 'türkiye turkiye tr bayrak flag turkey' },
      { emoji: '🇦🇿', keywords: 'azerbaycan az bayrak azerbaijan' },
      { emoji: '🇬🇧', keywords: 'ingiltere ingilizce uk gb english' },
      { emoji: '🇺🇸', keywords: 'amerika abd us usa' },
      { emoji: '🇩🇪', keywords: 'almanya de germany' },
      { emoji: '🇫🇷', keywords: 'fransa fr france' },
      { emoji: '🇯🇵', keywords: 'japonya jp japan' },
      { emoji: '🇰🇷', keywords: 'kore kr korea' },
      { emoji: '🇮🇹', keywords: 'italya it italy' },
      { emoji: '🇪🇸', keywords: 'ispanya es spain' },
      { emoji: '🇧🇷', keywords: 'brezilya br brazil' },
      { emoji: '🇵🇸', keywords: 'filistin ps palestine' },
    ],
  },
]

const ALL_EMOJIS = CATEGORIES.flatMap((cat) => cat.items)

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
    const q = query.trim().toLowerCase()
    if (!q) {
      return CATEGORIES.find((c) => c.id === activeCat)?.items ?? CATEGORIES[0].items
    }
    const seen = new Set<string>()
    return ALL_EMOJIS.filter((item) => {
      if (seen.has(item.emoji)) return false
      if (item.keywords.toLowerCase().includes(q) || item.emoji.includes(q)) {
        seen.add(item.emoji)
        return true
      }
      return false
    })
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
            placeholder="Emoji veya bayrak ara..."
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
          {CATEGORIES.map((cat) => (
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
              <span>{cat.label}</span>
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
                key={item.emoji}
                type="button"
                className="emoji-picker__item"
                title={item.keywords.split(' ')[0]}
                aria-label={`${item.emoji} ekle`}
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
