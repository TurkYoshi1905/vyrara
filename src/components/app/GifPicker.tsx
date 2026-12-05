import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { useFavoriteGifs } from '@/lib/favorite-gifs'
import { fetchTrendingGifs, searchKlipyGifs } from '@/lib/klipy'
import type { KlipyGif } from '@/lib/klipy'

type GifTab = 'trending' | 'favorites'

interface GifPickerProps {
  onSelect: (gifUrl: string) => void
  onClose: () => void
}

export function GifPicker({ onSelect, onClose }: GifPickerProps) {
  const { user } = useAuth()
  const { favorites, isFavorite, toggle } = useFavoriteGifs(user?.id)
  const rootRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<GifTab>('trending')
  const [query, setQuery] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [gifs, setGifs] = useState<KlipyGif[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (rootRef.current?.contains(target)) return
      if (target.closest('[data-picker-trigger="gif"]')) return
      onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [onClose])

  useEffect(() => {
    if (tab !== 'trending') return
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
  }, [query, tab, refreshTick])

  const visibleFavorites = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return favorites
    return favorites.filter(
      (item) => item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q),
    )
  }, [favorites, query])

  const displayedGifs: KlipyGif[] = tab === 'favorites' ? visibleFavorites : gifs

  return (
    <div ref={rootRef} className="gif-picker" role="dialog" aria-label="GIF seçici">
      <div className="gif-picker__head">
        <label className="gif-picker__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={tab === 'favorites' ? 'Favori GIF’lerde ara...' : 'Klipy’de GIF ara...'}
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
        {tab === 'trending' && !query.trim() && (
          <button
            type="button"
            className="icon-button"
            title="Farklı GIF’ler getir"
            aria-label="Farklı GIF’ler getir"
            onClick={() => setRefreshTick((n) => n + 1)}
          >
            <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          aria-label="GIF penceresini kapat"
          onClick={onClose}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <div className="gif-picker__tabs" role="tablist" aria-label="GIF sekmeleri">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'trending'}
          className={`gif-picker__tab ${tab === 'trending' ? 'is-active' : ''}`}
          onClick={() => setTab('trending')}
        >
          <i className="fa-solid fa-fire" aria-hidden="true" />
          <span>Popüler</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'favorites'}
          className={`gif-picker__tab ${tab === 'favorites' ? 'is-active' : ''}`}
          onClick={() => setTab('favorites')}
        >
          <i className="fa-solid fa-star" aria-hidden="true" />
          <span>Favorilerim</span>
          {favorites.length > 0 && <small>{favorites.length}</small>}
        </button>
      </div>

      <div className="gif-picker__body">
        {tab === 'trending' && loading ? (
          <div className="gif-picker__state">
            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
            <span>GIF’ler yükleniyor...</span>
          </div>
        ) : tab === 'trending' && error ? (
          <div className="gif-picker__state">{error}</div>
        ) : displayedGifs.length === 0 ? (
          <div className="gif-picker__state">
            {tab === 'favorites' ? (
              <>
                <i className="fa-regular fa-star" aria-hidden="true" />
                <span>
                  {query.trim()
                    ? 'Aramanla eşleşen favori GIF yok.'
                    : 'Henüz favori GIF eklemedin. Bir GIF’in üzerine gelip yıldıza tıkla.'}
                </span>
              </>
            ) : (
              <span>Sonuç bulunamadı.</span>
            )}
          </div>
        ) : (
          <div className="gif-picker__grid">
            {displayedGifs.map((gif) => {
              const starred = isFavorite(gif.url)
              return (
                <div key={gif.id} className="gif-picker__tile-wrap">
                  <button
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
                  <button
                    type="button"
                    className={`gif-star-btn ${starred ? 'is-starred' : ''}`}
                    title={starred ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                    aria-label={starred ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                    aria-pressed={starred}
                    onClick={(event) => {
                      event.stopPropagation()
                      toggle({
                        id: gif.id,
                        url: gif.url,
                        previewUrl: gif.previewUrl,
                        title: gif.title,
                      })
                    }}
                  >
                    <i
                      className={starred ? 'fa-solid fa-star' : 'fa-regular fa-star'}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <footer className="gif-picker__foot">
        <span className="klipy-badge">
          <img src="/klipy-logo.png" alt="Klipy" className="klipy-badge__logo" />
          <span>Powered by KLIPY</span>
        </span>
      </footer>
    </div>
  )
}
