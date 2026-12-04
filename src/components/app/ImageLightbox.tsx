import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface ImageLightboxProps {
  src: string | null
  onClose: () => void
}

export function ImageLightbox({ src, onClose }: ImageLightboxProps) {
  const [zoom, setZoom] = useState(1)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setZoom(1)
    setCopied(false)
    if (!src) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === '+' || event.key === '=') {
        setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))
      }
      if (event.key === '-') {
        setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))
      }
      if (event.key === '0') setZoom(1)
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
        </div>

        <div className="lightbox-toolbar">
          <button
            type="button"
            className="lightbox-btn"
            title="Uzaklaştır (-)"
            aria-label="Uzaklaştır"
            onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
          >
            <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn lightbox-btn--zoom"
            title="Boyutu sıfırla (0)"
            onClick={() => setZoom(1)}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="lightbox-btn"
            title="Yakınlaştır (+)"
            aria-label="Yakınlaştır"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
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
        className="lightbox-stage"
        onClick={onClose}
        onWheel={(event) => {
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault()
            const delta = event.deltaY < 0 ? 0.15 : -0.15
            setZoom((z) => Math.min(3, Math.max(0.5, +(z + delta).toFixed(2))))
          }
        }}
      >
        <img
          src={src}
          alt="Sohbet görseli"
          className="lightbox-image"
          style={{ transform: `scale(${zoom})` }}
          onClick={(event) => {
            event.stopPropagation()
            setZoom((z) => (z === 1 ? 1.75 : 1))
          }}
        />
      </div>
    </div>,
    document.body,
  )
}
