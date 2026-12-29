import { useEffect, useRef } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  CHANNELS_WIDTH_DEFAULT,
  CHANNELS_WIDTH_MAX,
  CHANNELS_WIDTH_MIN,
  clampChannelsWidth,
} from '@/lib/preferences'

interface SidebarResizeHandleProps {
  /** Kaydedilmiş genişlik (yoksa null) — aria değeri için. */
  width: number | null
  onCommit: (width: number | null) => void
}

/**
 * Kanal listesi sağ kenar tutamacı. Sürükleme sırasında React state'ine
 * dokunmadan CSS değişkenini doğrudan günceller; bırakınca tek seferde kalıcılaştırır.
 */
export function SidebarResizeHandle({ width, onCommit }: SidebarResizeHandleProps) {
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null)
  const currentWidth =
    width ?? clampChannelsWidth(CHANNELS_WIDTH_DEFAULT, window.innerWidth)

  // Sürükleme sırasında bileşen kaldırılırsa gövde stillerini geri yükle.
  useEffect(() => {
    return () => {
      if (dragRef.current) {
        dragRef.current = null
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
  }, [])

  function applyLive(nextWidth: number) {
    document.documentElement.style.setProperty('--channels-w', `${nextWidth}px`)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = {
      startX: event.clientX,
      startWidth: clampChannelsWidth(
        width ?? CHANNELS_WIDTH_DEFAULT,
        window.innerWidth,
      ),
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // yoksay
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return
    const next = clampChannelsWidth(
      drag.startWidth + (event.clientX - drag.startX),
      window.innerWidth,
    )
    applyLive(next)
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    const next = clampChannelsWidth(
      drag.startWidth + (event.clientX - drag.startX),
      window.innerWidth,
    )
    onCommit(next)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const base = width ?? CHANNELS_WIDTH_DEFAULT
    let next: number | null = null
    if (event.key === 'ArrowLeft') next = base - 8
    else if (event.key === 'ArrowRight') next = base + 8
    else if (event.key === 'Home') next = CHANNELS_WIDTH_MIN
    else if (event.key === 'End') next = CHANNELS_WIDTH_MAX
    if (next === null) return
    event.preventDefault()
    const clamped = clampChannelsWidth(next, window.innerWidth)
    applyLive(clamped)
    onCommit(clamped)
  }

  return (
    <div
      className="sidebar-resize-handle"
      role="separator"
      aria-orientation="vertical"
      aria-label="Kanal listesi genişliği"
      aria-valuemin={CHANNELS_WIDTH_MIN}
      aria-valuemax={CHANNELS_WIDTH_MAX}
      aria-valuenow={Math.round(currentWidth)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => onCommit(null)}
      onKeyDown={handleKeyDown}
    />
  )
}
