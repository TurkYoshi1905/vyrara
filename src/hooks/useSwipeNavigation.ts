import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

interface SwipeNavigationOptions {
  onSwipeLeft: () => void
  onSwipeRight: () => void
}

const SWIPE_THRESHOLD = 72

/**
 * Mobil yatay sürükleme navigasyonu (yalnızca dokunma + ≤768px).
 * Dikey kaydırma ve form öğeleriyle çakışmayı guard'larla önler:
 * dikey baskın hareket, input/textarea ve [data-swipe-ignore] alanları yok sayılır.
 */
export function useSwipeNavigation({ onSwipeLeft, onSwipeRight }: SwipeNavigationOptions) {
  const startRef = useRef<{ x: number; y: number; id: number } | null>(null)
  const firedRef = useRef(false)
  const callbacksRef = useRef({ onSwipeLeft, onSwipeRight })
  callbacksRef.current = { onSwipeLeft, onSwipeRight }

  function isEnabled(): boolean {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 768px)').matches
    )
  }

  function handlePointerDown(event: ReactPointerEvent) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, select, [data-swipe-ignore]')) return
    startRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
    firedRef.current = false
  }

  function handlePointerMove(event: ReactPointerEvent) {
    const start = startRef.current
    if (!start || firedRef.current || event.pointerId !== start.id) return
    if (!isEnabled()) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dy) > 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (Math.abs(dx) < SWIPE_THRESHOLD) return
    firedRef.current = true
    startRef.current = null
    if (dx > 0) callbacksRef.current.onSwipeRight()
    else callbacksRef.current.onSwipeLeft()
  }

  function reset() {
    startRef.current = null
  }

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: reset,
    onPointerCancel: reset,
  }
}
