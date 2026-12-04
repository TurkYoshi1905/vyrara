import { useEffect, useState } from 'react'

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
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === '+' || event.key === '=') setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))
      if (event.key === '-') setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [src, onClose])

  if (!src) return null

  async function handleCopy() {
    if (!src) return
    try {
      await navigator.clipboard.writeText(src)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Pano erişimi reddedildiyse sessizce yoksayılır.
    }
  }

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Görsel inceleyici"
      onClick={onClose}
    >
      <div className="lightbox-stage" onClick={(event) => event.stopPropagation()}>
        <img
          src={src}
          alt="Sohbet görseli"
          className="lightbox-image"
          style={{ transform: `scale(${zoom})` }}
          onClick={() => setZoom((z) => (z === 1 ? 1.75 : 1))}
        />
      </div>

      <div className="lightbox-toolbar" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="lightbox-btn"
          title="Uzaklaştır"
          aria-label="Uzaklaştır"
          onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
        >
          <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lightbox-btn lightbox-btn--zoom"
          title="Boyutu sıfırla"
          onClick={() => setZoom(1)}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          className="lightbox-btn"
          title="Yakınlaştır"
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
    </div>
  )
}
