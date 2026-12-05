import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface ImageLightboxProps {
  src: string | null
  onClose: () => void
}

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3.5

export function ImageLightbox({ src, onClose }: ImageLightboxProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [copied, setCopied] = useState(false)
  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null)

  function applyZoom(updater: (current: number) => number) {
    setZoom((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +updater(current).toFixed(2)))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setDragging(false)
    setCopied(false)
    if (!src) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === '+' || event.key === '=') {
        applyZoom((z) => z + 0.25)
      }
      if (event.key === '-') {
        applyZoom((z) => z - 0.25)
      }
      if (event.key === '0') {
        setZoom(1)
        setPan({ x: 0, y: 0 })
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [src, onClose])

  if (!src) return null

  const fileLabel = (() => {
    try {
      const pathPart = new URL(src).pathname.split('/').pop() || 'Görsel'
      return decodeURIComponent(pathPart).slice(0, 48)
    } catch {
      return 'Görsel'
    }
  })()

  async function handleCopy() {
    if (!src) return
    try {
      await navigator.clipboard.writeText(src)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Pano erişimi reddedildiyse yoksayılır.
    }
  }

  return createPortal(
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Görsel inceleyici"
      onClick={onClose}
    >
      <header className="lightbox-topbar" onClick={(event) => event.stopPropagation()}>
        <div className="lightbox-topbar__info">
          <i className="fa-regular fa-image" aria-hidden="true" />
          <span title={fileLabel}>{fileLabel}</span>
          {zoom > 1 && <small className="lightbox-topbar__hint">Sürükleyerek gezinebilirsin</small>}
        </div>

        <div className="lightbox-toolbar">
          <button
            type="button"
            className="lightbox-btn"
            title="Uzaklaştır (-)"
            aria-label="Uzaklaştır"
            onClick={() => applyZoom((z) => z - 0.25)}
          >
            <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn lightbox-btn--zoom"
            title="Boyutu ve konumu sıfırla (0)"
            onClick={() => {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="lightbox-btn"
            title="Yakınlaştır (+)"
            aria-label="Yakınlaştır"
            onClick={() => applyZoom((z) => z + 0.25)}
          >
            <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
          </button>

          <span className="lightbox-divider" aria-hidden="true" />

          <a
            className="lightbox-btn"
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            title="Orijinali yeni sekmede aç"
            aria-label="Orijinali yeni sekmede aç"
          >
            <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
          </a>
          <a
            className="lightbox-btn"
            href={src}
            download
            target="_blank"
            rel="noopener noreferrer"
            title="İndir"
            aria-label="İndir"
          >
            <i className="fa-solid fa-download" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="lightbox-btn"
            title={copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
            aria-label="Bağlantıyı kopyala"
            onClick={() => void handleCopy()}
          >
            <i className={copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn is-close"
            title="Kapat (Esc)"
            aria-label="Kapat"
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        className={`lightbox-stage ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
        onWheel={(event) => {
          event.preventDefault()
          const delta = event.deltaY < 0 ? 0.2 : -0.2
          applyZoom((z) => z + delta)
        }}
        onPointerMove={(event) => {
          const origin = dragOriginRef.current
          if (!origin || zoom <= 1) return
          const dx = event.clientX - origin.x
          const dy = event.clientY - origin.y
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            origin.moved = true
          }
          setPan({ x: origin.panX + dx, y: origin.panY + dy })
        }}
        onPointerUp={() => {
          if (dragOriginRef.current) {
            dragOriginRef.current = null
            setDragging(false)
          }
        }}
        onPointerCancel={() => {
          dragOriginRef.current = null
          setDragging(false)
        }}
      >
        <img
          src={src}
          alt="Sohbet görseli"
          draggable={false}
          className={`lightbox-image ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.stopPropagation()
            if (zoom > 1) {
              dragOriginRef.current = {
                x: event.clientX,
                y: event.clientY,
                panX: pan.x,
                panY: pan.y,
                moved: false,
              }
              setDragging(true)
            }
          }}
          onClick={(event) => {
            event.stopPropagation()
            if (dragOriginRef.current?.moved) return
            if (zoom === 1) {
              applyZoom(() => 1.75)
            } else {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }
          }}
        />
      </div>
    </div>,
    document.body,
  )
}
