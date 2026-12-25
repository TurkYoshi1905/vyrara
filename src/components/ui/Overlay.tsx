import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface OverlayProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  labelledBy: string
  /** center: ortalanmış panel. side: ekranın solundan gelen çekmece. */
  variant?: 'center' | 'side'
  className?: string
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Açık overlay'lerin kayıt sırası; yalnızca en üstteki katman ESC/trap'e cevap verir. */
const overlayStack: string[] = []

/** Portal + blur arka plan + Escape + dış tıklama + focus trap + scroll kilidi. */
export function Overlay({
  open,
  onClose,
  children,
  labelledBy,
  variant = 'center',
  className = '',
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const overlayId = useId()

  useEffect(() => {
    if (!open) return

    const isFirst = overlayStack.length === 0
    overlayStack.push(overlayId)
    const previousOverflow = document.body.style.overflow
    if (isFirst) {
      restoreRef.current = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
    }

    const isTop = () => overlayStack[overlayStack.length - 1] === overlayId

    function handleKeyDown(event: KeyboardEvent) {
      if (!isTop()) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return

      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    if (isTop()) {
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const index = overlayStack.indexOf(overlayId)
      if (index !== -1) overlayStack.splice(index, 1)
      if (overlayStack.length === 0) {
        document.body.style.overflow = previousOverflow
        restoreRef.current?.focus()
      }
    }
  }, [open, overlayId])

  if (!open) return null

  return createPortal(
    <div
      className={`overlay overlay--${variant}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current()
      }}
    >
      <div
        ref={panelRef}
        className={`overlay__panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
