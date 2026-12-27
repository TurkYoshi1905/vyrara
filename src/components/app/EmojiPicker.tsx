import { useEffect, useMemo, useRef, useState } from 'react'
import { Twemoji } from '@/components/ui/Twemoji'
import { EmojiTooltip } from '@/components/ui/EmojiTooltip'
import { CustomEmojiGlyph } from '@/components/app/MessageReactions'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { EMOJI_CATEGORIES, searchEmojis } from '@/lib/emojis'
import type { CustomEmoji } from '@/types/custom-emoji'

export interface PickerAnchorRect {
  top: number
  bottom: number
  left: number
  right: number
  width: number
}

interface EmojiPickerProps {
  /** Composer modu: seçilen Unicode karakteri (veya custom shortcode) metne ekler. */
  onSelect?: (emoji: string) => void
  /** Reaksiyon modu: Unicode seçim. */
  onSelectUnicode?: (emoji: string) => void
  /** Reaksiyon modu: özel emoji seçimi. */
  onSelectCustom?: (emoji: CustomEmoji) => void
  onClose: () => void
  /** Aktif sunucunun özel emojileri; boşsa Sunucu sekmesi görünmez. */
  customEmojis?: CustomEmoji[]
  /** Verilirse seçici tetikleyiciye sabitlenir (reaksiyon modu). */
  anchorRect?: PickerAnchorRect | null
}

const CAT_LABEL_KEYS: Record<string, TranslationKey> = {
  frequent: 'emojiPicker.catFrequent',
  faces: 'emojiPicker.catFaces',
  gestures: 'emojiPicker.catGestures',
  hearts: 'emojiPicker.catHearts',
  activities: 'emojiPicker.catActivities',
  objects: 'emojiPicker.catObjects',
  nature: 'emojiPicker.catNature',
  food: 'emojiPicker.catFood',
  flags: 'emojiPicker.catFlags',
}

const ANCHORED_WIDTH = 360
const ANCHORED_EST_HEIGHT = 380

export function EmojiPicker({
  onSelect,
  onSelectUnicode,
  onSelectCustom,
  onClose,
  customEmojis = [],
  anchorRect = null,
}: EmojiPickerProps) {
  const { t, language } = useI18n()
  const rootRef = useRef<HTMLDivElement>(null)
  const [activeCat, setActiveCat] = useState<string>(customEmojis.length > 0 ? 'server' : 'frequent')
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
      if (target.closest('[data-reaction-picker-trigger]')) return
      onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [onClose])

  // Anchored seçici, dayandığı mesaj kayınca havada kalmasın.
  useEffect(() => {
    if (!anchorRect) return
    function handleScrollOrResize() {
      onClose()
    }
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [anchorRect, onClose])

  const customMatches = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^:/, '')
    if (!q) return []
    return customEmojis.filter((emoji) => emoji.name.includes(q)).slice(0, 24)
  }, [customEmojis, query])

  const unicodeItems = useMemo(() => {
    if (query.trim()) return searchEmojis(query, 64)
    if (activeCat === 'server') return []
    return EMOJI_CATEGORIES.find((c) => c.id === activeCat)?.items ?? EMOJI_CATEGORIES[0].items
  }, [activeCat, query])

  const searching = query.trim().length > 0
  const showCustomGrid = !searching && activeCat === 'server'
  const showCustomSearch = searching && customMatches.length > 0
  const isEmpty = searching
    ? customMatches.length === 0 && unicodeItems.length === 0
    : showCustomGrid
      ? customEmojis.length === 0
      : unicodeItems.length === 0

  function handleUnicode(emoji: string) {
    if (onSelectUnicode) onSelectUnicode(emoji)
    else onSelect?.(emoji)
  }

  function handleCustom(emoji: CustomEmoji) {
    if (onSelectCustom) onSelectCustom(emoji)
    else onSelect?.(`:${emoji.name}: `)
  }

  let anchoredStyle: React.CSSProperties | undefined
  if (anchorRect) {
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const width = Math.min(ANCHORED_WIDTH, viewportWidth - 16)
    const height = Math.min(ANCHORED_EST_HEIGHT, viewportHeight - 16)
    const left = Math.max(8, Math.min(anchorRect.left, viewportWidth - width - 8))
    const preferredTop =
      anchorRect.top > height + 16
        ? anchorRect.top - height - 8
        : anchorRect.bottom + 8
    const top = Math.max(8, Math.min(preferredTop, viewportHeight - height - 8))
    anchoredStyle = { position: 'fixed', left, top, width, height, zIndex: 90 }
  }

  const tabs = [
    ...(customEmojis.length > 0
      ? [{ id: 'server', label: t('emojiPicker.serverTab'), icon: 'fa-face-smile' }]
      : []),
    ...EMOJI_CATEGORIES.map((cat) => ({
      id: cat.id,
      label: CAT_LABEL_KEYS[cat.id] ? t(CAT_LABEL_KEYS[cat.id]) : cat.label,
      icon: cat.icon,
    })),
  ]

  return (
    <div
      ref={rootRef}
      className={`emoji-picker ${anchorRect ? 'emoji-picker--anchored' : ''}`}
      style={anchoredStyle}
      role="dialog"
      aria-label={t('common.emojiSelect')}
    >
      <div className="emoji-picker__search-row">
        <label className="emoji-picker__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('emojiPicker.searchPlaceholder')}
            aria-label={t('emojiPicker.searchAria')}
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="gif-picker__clear"
              aria-label={t('common.clearSearch')}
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
          aria-label={t('emojiPicker.close')}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      {!searching && (
        <div className="emoji-picker__tabs" role="tablist" aria-label={t('emojiPicker.categoriesAria')}>
          {tabs.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCat === cat.id}
              className={`emoji-picker__tab ${activeCat === cat.id ? 'is-active' : ''}`}
              aria-label={cat.label}
              onClick={() => setActiveCat(cat.id)}
            >
              <i className={`fa-solid ${cat.icon}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="emoji-picker__body">
        {isEmpty ? (
          <div className="emoji-picker__empty">{t('emojiPicker.empty')}</div>
        ) : (
          <>
            {(showCustomGrid || showCustomSearch) && (
              <>
                {searching && <div className="emoji-picker__section">{t('emojiPicker.serverEmojis')}</div>}
                <div className="emoji-picker__grid">
                  {(searching ? customMatches : customEmojis).map((emoji) => (
                    <button
                      key={emoji.id}
                      type="button"
                      className="emoji-picker__item"
                      aria-label={t('emojiPicker.addAria').replace('{name}', `:${emoji.name}:`)}
                      onClick={() => handleCustom(emoji)}
                    >
                      <CustomEmojiGlyph emoji={emoji} size={22} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {unicodeItems.length > 0 && (
              <>
                {searching && customMatches.length > 0 && (
                  <div className="emoji-picker__section">Unicode</div>
                )}
                <div className="emoji-picker__grid">
                  {unicodeItems.map((item) => (
                    <EmojiTooltip
                      key={`${item.emoji}-${item.shortcode}`}
                      content={
                        <span className="emoji-tooltip__body">
                          <Twemoji emoji={item.emoji} size={28} />
                          <span className="emoji-tooltip__name">
                            {language === 'en'
                              ? `:${item.shortcode}:`
                              : `:${item.shortcode}: — ${item.trName}`}
                          </span>
                        </span>
                      }
                    >
                      <button
                        type="button"
                        className="emoji-picker__item"
                        aria-label={t('emojiPicker.addAria').replace(
                          '{name}',
                          language === 'en' ? item.shortcode : item.trName,
                        )}
                        onClick={() => handleUnicode(item.emoji)}
                      >
                        <Twemoji emoji={item.emoji} size={22} />
                      </button>
                    </EmojiTooltip>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
