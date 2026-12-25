import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface EmojiTooltipProps {
  /** Tooltip içinde gösterilecek içerik (önizleme + etiket + özet). */
  content: ReactNode
  children: ReactNode
  disabled?: boolean
}

interface AnchorRect {
  top: number
  right: number
  bottom: number
  left: number
  width: number
}

const OPEN_DELAY_MS = 350
const CLOSE_DELAY_MS = 120
const LONG_PRESS_MS = 450
const VIEWPORT_GAP = 8

/**
 * Tarayıcı `title`'ının yerine kullanılan özel tooltip.
 * Hover/focus + dokunmatik uzun basmada açılır; flip/shift ile viewport içinde kalır.
 */
export function EmojiTooltip({ content, children, disabled = false }: EmojiTooltipProps) {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const openTimerRef = useRef<number | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const longPressTimerRef = useRef<number | null>(null)
  const [anchor, setAnchor] = useState<AnchorRect | null>(null)
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null)

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current)
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
    if (longPressTimerRef.current !== null) window.clearTimeout(longPressTimerRef.current)
    openTimerRef.current = null
    closeTimerRef.current = null
    longPressTimerRef.current = null
  }, [])

  const hide = useCallback(() => {
    clearTimers()
    setAnchor(null)
    setMeasured(null)
  }, [clearTimers])

  const show = useCallback((delay: number) => {
    if (disabled) return
    clearTimers()
    openTimerRef.current = window.setTimeout(() => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      setMeasured(null)
      setAnchor({
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
      })
    }, delay)
  }, [disabled, clearTimers])

  const scheduleHide = useCallback(() => {
    clearTimers()
    closeTimerRef.current = window.setTimeout(() => {
      setAnchor(null)
      setMeasured(null)
    }, CLOSE_DELAY_MS)
  }, [clearTimers])

  // Ölçüm fazı: tooltip gizliyken boyutunu al, sonra flip/shift ile yerleştir.
  useLayoutEffect(() => {
    if (!anchor || measured) return
    const el = tooltipRef.current
    if (!el) return
    setMeasured({ width: el.offsetWidth, height: el.offsetHeight })
  }, [anchor, measured])

  useEffect(() => {
    if (!anchor) return
    function handleScrollOrResize() {
      hide()
    }
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [anchor, hide])

  useEffect(() => clearTimers, [clearTimers])

  let style: React.CSSProperties | undefined
  if (anchor && measured) {
    const centerX = anchor.left + anchor.width / 2
    let left = centerX - measured.width / 2
    left = Math.max(VIEWPORT_GAP, Math.min(left, window.innerWidth - measured.width - VIEWPORT_GAP))
    const belowTop = anchor.bottom + 6
    const aboveTop = anchor.top - measured.height - 6
    const top = belowTop + measured.height <= window.innerHeight - VIEWPORT_GAP || aboveTop < VIEWPORT_GAP
      ? belowTop
      : aboveTop
    style = { left, top }
  } else if (anchor) {
    style = { left: anchor.left, top: anchor.bottom + 6, visibility: 'hidden' }
  }

  return (
    <span
      ref={triggerRef}
      className="emoji-tooltip-trigger"
      onMouseEnter={() => {
        if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
        if (!anchor) show(OPEN_DELAY_MS)
      }}
      onMouseLeave={scheduleHide}
      onFocus={() => show(0)}
      onBlur={scheduleHide}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') {
          longPressTimerRef.current = window.setTimeout(() => show(0), LONG_PRESS_MS)
        }
      }}
      onPointerUp={() => {
        if (longPressTimerRef.current !== null) window.clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }}
      onPointerCancel={() => {
        if (longPressTimerRef.current !== null) window.clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }}
      onTouchMove={() => {
        if (longPressTimerRef.current !== null) window.clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }}
    >
      {children}
      {anchor &&
        createPortal(
          <div
            ref={tooltipRef}
            className="emoji-tooltip"
            role="tooltip"
            style={style}
            onMouseEnter={() => {
              if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
              closeTimerRef.current = null
            }}
            onMouseLeave={scheduleHide}
          >
            {content}
          </div>,
          document.body,
        )}
    </span>
  )
}
