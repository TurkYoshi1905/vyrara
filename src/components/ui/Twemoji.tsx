import { Fragment, useState } from 'react'

const PRIMARY_CDN = 'https://cdn.jsdelivr.net/npm/@twemoji/svg@latest/2'
const FALLBACK_CDN = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg'

/**
 * Bir Unicode emoji dizisini Twemoji dosya adına (hex codepoint) çevirir.
 * ZWJ (\u200d) yoksa varyasyon seçici (\ufe0f) kaldırılır; Twemoji standardı budur.
 */
function toTwemojiCodePoint(emoji: string): string {
  const hasZwj = emoji.includes('\u200d')
  const points: string[] = []
  for (const ch of emoji) {
    const cp = ch.codePointAt(0)
    if (cp === undefined) continue
    if (!hasZwj && cp === 0xfe0f) continue
    points.push(cp.toString(16))
  }
  return points.join('-')
}

interface TwemojiProps {
  emoji: string
  size?: number | string
  className?: string
  label?: string
}

export function Twemoji({ emoji, size = '1.2em', className, label }: TwemojiProps) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'native'>('primary')
  const code = toTwemojiCodePoint(emoji)

  if (!code || stage === 'native') {
    return (
      <span className={className} role="img" aria-label={label ?? emoji}>
        {emoji}
      </span>
    )
  }

  const src = stage === 'primary' ? `${PRIMARY_CDN}/${code}.svg` : `${FALLBACK_CDN}/${code}.svg`

  return (
    <img
      src={src}
      alt={emoji}
      aria-label={label}
      draggable={false}
      loading="lazy"
      decoding="async"
      className={className ? `twemoji ${className}` : 'twemoji'}
      style={{ width: size, height: size }}
      onError={() => setStage((prev) => (prev === 'primary' ? 'fallback' : 'native'))}
    />
  )
}

/**
 * Bayraklar (Regional Indicators), ZWJ dizileri, keycap emojiler ve standart
 * Extended_Pictographic emojileri yakalar.
 */
const EMOJI_REGEX =
  /((?:[\u{1F1E6}-\u{1F1FF}]{2})|(?:[#*0-9]\uFE0F?\u20E3)|(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*))/gu

export function TwemojiText({ text }: { text: string }) {
  if (!text) return null
  const parts = text.split(EMOJI_REGEX)
  if (parts.length === 1) return <>{text}</>

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null
        if (idx % 2 === 1) {
          return <Twemoji key={`e-${idx}`} emoji={part} size="1.2em" />
        }
        return <Fragment key={`t-${idx}`}>{part}</Fragment>
      })}
    </>
  )
}
