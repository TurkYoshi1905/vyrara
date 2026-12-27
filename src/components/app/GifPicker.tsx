import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { useFavoriteGifs } from '@/lib/favorite-gifs'
import { fetchTrendingGifs, searchKlipyGifs } from '@/lib/klipy'
import type { KlipyGif } from '@/lib/klipy'

type GifTab = 'trending' | 'favorites'

interface GifPickerProps {
  onSelect: (gifUrl: string) => void
  onClose: () => void
}

export function GifPicker({ onSelect, onClose }: GifPickerProps) {
  const { t } = useI18n()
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
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (rootRef.current?.contains(target)) return
      if (target.closest('[data-picker-trigger="gif"]')) return
      onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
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
          setError(t('gif.loadFailed'))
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
    <div ref={rootRef} className="gif-picker" role="dialog" aria-label={t('gif.title')}>
      <div className="gif-picker__head">
        <label className="gif-picker__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={tab === 'favorites' ? t('gif.searchFav') : t('gif.searchKlipy')}
            aria-label={t('gif.searchAria')}
            autoFocus={
              typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches
            }
          />
          {query && (
            <button
              type="button"
              className="gif-picker__clear"
              aria-label={t('gif.clear')}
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
            title={t('gif.refresh')}
            aria-label={t('gif.refresh')}
            onClick={() => setRefreshTick((n) => n + 1)}
          >
            <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          aria-label={t('gif.close')}
          onClick={onClose}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <div className="gif-picker__tabs" role="tablist" aria-label={t('gif.tabsAria')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'trending'}
          className={`gif-picker__tab ${tab === 'trending' ? 'is-active' : ''}`}
          onClick={() => setTab('trending')}
        >
          <i className="fa-solid fa-fire" aria-hidden="true" />
          <span>{t('gif.trending')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'favorites'}
          className={`gif-picker__tab ${tab === 'favorites' ? 'is-active' : ''}`}
          onClick={() => setTab('favorites')}
        >
          <i className="fa-solid fa-star" aria-hidden="true" />
          <span>{t('gif.favorites')}</span>
          {favorites.length > 0 && <small>{favorites.length}</small>}
        </button>
      </div>

      <div className="gif-picker__body">
        {tab === 'trending' && loading ? (
          <div className="gif-picker__state">
            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
            <span>{t('gif.loading')}</span>
          </div>
        ) : tab === 'trending' && error ? (
          <div className="gif-picker__state">{error}</div>
        ) : displayedGifs.length === 0 ? (
          <div className="gif-picker__state">
            {tab === 'favorites' ? (
              <>
                <i className="fa-regular fa-star" aria-hidden="true" />
                <span>{query.trim() ? t('gif.noFavMatch') : t('gif.noFav')}</span>
              </>
            ) : (
              <span>{t('gif.noResults')}</span>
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
                    title={starred ? t('gif.removeFav') : t('gif.addFav')}
                    aria-label={starred ? t('gif.removeFav') : t('gif.addFav')}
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
