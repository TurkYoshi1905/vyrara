import { useEffect, useState } from 'react'
import { fetchTrendingGifs, searchKlipyGifs } from '@/lib/klipy'
import type { KlipyGif } from '@/lib/klipy'

interface GifPickerProps {
  onSelect: (gifUrl: string) => void
  onClose: () => void
}

export function GifPicker({ onSelect, onClose }: GifPickerProps) {
  const [query, setQuery] = useState('')
  const [gifs, setGifs] = useState<KlipyGif[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      const task = query.trim()
        ? searchKlipyGifs(query, controller.signal)
        : fetchTrendingGifs(controller.signal)
      void task
        .then((items) => {
          setGifs(items)
        })
        .catch((cause) => {
          if (cause instanceof DOMException && cause.name === 'AbortError') return
          setError('GIF’ler yüklenemedi.')
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, query.trim() ? 300 : 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <div className="gif-picker" role="dialog" aria-label="GIF seçici">
      <div className="gif-picker__head">
        <label className="gif-picker__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Klipy’de GIF ara..."
            aria-label="GIF ara"
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="gif-picker__clear"
              aria-label="Temizle"
              onClick={() => setQuery('')}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          )}
        </label>
        <button
          type="button"
          className="icon-button"
          aria-label="GIF penceresini kapat"
          onClick={onClose}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <div className="gif-picker__body">
        {loading ? (
          <div className="gif-picker__state">
            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
            <span>GIF’ler yükleniyor...</span>
          </div>
        ) : error ? (
          <div className="gif-picker__state">{error}</div>
        ) : gifs.length === 0 ? (
          <div className="gif-picker__state">Sonuç bulunamadı.</div>
        ) : (
          <div className="gif-picker__grid">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                type="button"
                className="gif-picker__tile"
                title={gif.title}
                onClick={() => {
                  onSelect(gif.url)
                  onClose()
                }}
              >
                <img src={gif.previewUrl} alt={gif.title} loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>

      <footer className="gif-picker__foot">
        <span className="klipy-badge">
          <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
            <rect width="20" height="20" rx="5" fill="#C6FF33" />
            <path
              d="M6.2 5.2v9.6M6.2 10l4.8-4.8M8.8 7.8l5 7"
              stroke="#0B0E12"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <span>Powered by KLIPY</span>
        </span>
      </footer>
    </div>
  )
}
