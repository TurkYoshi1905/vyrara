import { useEffect, useState } from 'react'

export interface FavoriteGif {
  id: string
  url: string
  previewUrl: string
  title: string
  addedAt: number
}

const STORAGE_PREFIX = 'vyrara.favoriteGifs'
const CHANGE_EVENT = 'vyrara:favorite-gifs-changed'

function storageKey(userId?: string | null): string {
  return userId ? `${STORAGE_PREFIX}.${userId}` : `${STORAGE_PREFIX}.guest`
}

export function loadFavoriteGifs(userId?: string | null): FavoriteGif[] {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is FavoriteGif =>
        Boolean(item) && typeof item.url === 'string' && typeof item.previewUrl === 'string',
    )
  } catch {
    return []
  }
}

function saveFavoriteGifs(userId: string | null | undefined, items: FavoriteGif[]) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(items.slice(0, 120)))
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
  } catch {
    // Depolama doluysa sessizce yoksayılır.
  }
}

export function toggleFavoriteGif(
  userId: string | null | undefined,
  gif: { id?: string; url: string; previewUrl?: string; title?: string },
): boolean {
  const current = loadFavoriteGifs(userId)
  const exists = current.some((item) => item.url === gif.url)
  if (exists) {
    saveFavoriteGifs(
      userId,
      current.filter((item) => item.url !== gif.url),
    )
    return false
  }
  const next: FavoriteGif = {
    id: gif.id || gif.url,
    url: gif.url,
    previewUrl: gif.previewUrl || gif.url,
    title: gif.title?.trim() || 'Favori GIF',
    addedAt: Date.now(),
  }
  saveFavoriteGifs(userId, [next, ...current])
  return true
}

export function useFavoriteGifs(userId?: string | null) {
  const [favorites, setFavorites] = useState<FavoriteGif[]>(() => loadFavoriteGifs(userId))

  useEffect(() => {
    setFavorites(loadFavoriteGifs(userId))
    function sync() {
      setFavorites(loadFavoriteGifs(userId))
    }
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [userId])

  const favoriteUrls = new Set(favorites.map((item) => item.url))

  return {
    favorites,
    isFavorite: (url: string) => favoriteUrls.has(url),
    toggle: (gif: { id?: string; url: string; previewUrl?: string; title?: string }) =>
      toggleFavoriteGif(userId, gif),
  }
}
