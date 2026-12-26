import { Fragment, useEffect, useState } from 'react'
import { getCachedTwemoji, loadTwemojiSvg, toTwemojiCodePoint } from '@/lib/twemoji-cache'

interface TwemojiProps {
  emoji: string
  size?: number | string
  className?: string
  label?: string
}

export function Twemoji({ emoji, size = '1.2em', className, label }: TwemojiProps) {
  const code = toTwemojiCodePoint(emoji)
  const [dataUri, setDataUri] = useState<string | null>(() =>
    code ? getCachedTwemoji(code) : null,
  )
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!code) return
    setFailed(false)
    const existing = getCachedTwemoji(code)
    if (existing) {
      setDataUri(existing)
      setFailed(false)
      return
    }
    let active = true
    void loadTwemojiSvg(code).then((uri) => {
      if (!active) return
      if (uri) {
        setDataUri(uri)
        setFailed(false)
      } else {
        setFailed(true)
      }
    })
    return () => {
      active = false
    }
  }, [code])

  if (!code || failed || !dataUri) {
    return (
      <span
        className={className ? `twemoji-native ${className}` : 'twemoji-native'}
        role="img"
        aria-label={label ?? emoji}
        style={{ fontSize: typeof size === 'number' ? `${Math.round(size * 0.85)}px` : size }}
      >
        {emoji}
      </span>
    )
  }

  return (
    <img
      src={dataUri}
      alt={emoji}
      aria-label={label}
      draggable={false}
      className={className ? `twemoji ${className}` : 'twemoji'}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  )
}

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
