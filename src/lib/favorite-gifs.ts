import { useEffect, useState } from 'react'
import { translateCurrent } from '@/lib/preferences'
import { supabase } from '@/lib/supabase'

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

interface SavedGifRow {
  url: string
  preview_url: string
  gif_id: string | null
  title: string
  created_at: string
}

async function pushSavedGif(userId: string, gif: FavoriteGif): Promise<void> {
  const { error } = await supabase.from('saved_gifs').upsert(
    {
      user_id: userId,
      url: gif.url,
      preview_url: gif.previewUrl,
      gif_id: gif.id && gif.id !== gif.url ? gif.id : null,
      title: gif.title.slice(0, 200),
    },
    { onConflict: 'user_id,url', ignoreDuplicates: true },
  )
  if (error) throw error
}

async function removeSavedGif(userId: string, url: string): Promise<void> {
  const { error } = await supabase
    .from('saved_gifs')
    .delete()
    .eq('user_id', userId)
    .eq('url', url)
  if (error) throw error
}

/**
 * Supabase'deki kayıtlı GIF'leri yerel önbellekle birleştirir (PC <-> mobil).
 * Uzak kayıtlar otoritedir; henüz senkronlanmamış yerel kayıtlar buluta yazılır.
 */
export async function syncFavoriteGifs(userId: string): Promise<FavoriteGif[]> {
  const local = loadFavoriteGifs(userId)
  const { data, error } = await supabase
    .from('saved_gifs')
    .select('url, preview_url, gif_id, title, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(120)
  if (error) throw error

  const remote = ((data ?? []) as SavedGifRow[]).map(
    (row): FavoriteGif => ({
      id: row.gif_id ?? row.url,
      url: row.url,
      previewUrl: row.preview_url,
      title: row.title || translateCurrent('common.favoriteGif'),
      addedAt: new Date(row.created_at).getTime() || Date.now(),
    }),
  )

  const byUrl = new Map<string, FavoriteGif>()
  for (const gif of local) byUrl.set(gif.url, gif)
  for (const gif of remote) byUrl.set(gif.url, gif)
  const merged = Array.from(byUrl.values())
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 120)

  saveFavoriteGifs(userId, merged)

  const remoteUrls = new Set(remote.map((gif) => gif.url))
  const missing = merged.filter((gif) => !remoteUrls.has(gif.url))
  await Promise.allSettled(missing.map((gif) => pushSavedGif(userId, gif)))
  return merged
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
    if (userId) {
      void removeSavedGif(userId, gif.url).catch((cause) => {
        console.error('[Vyrara] Kayıtlı GIF buluttan kaldırılamadı:', cause)
      })
    }
    return false
  }
  const next: FavoriteGif = {
    id: gif.id || gif.url,
    url: gif.url,
    previewUrl: gif.previewUrl || gif.url,
    title: gif.title?.trim() || translateCurrent('common.favoriteGif'),
    addedAt: Date.now(),
  }
  saveFavoriteGifs(userId, [next, ...current])
  if (userId) {
    void pushSavedGif(userId, next).catch((cause) => {
      console.error('[Vyrara] Kayıtlı GIF buluta yazılamadı:', cause)
    })
  }
  return true
}

export function useFavoriteGifs(userId?: string | null) {
  const [favorites, setFavorites] = useState<FavoriteGif[]>(() => loadFavoriteGifs(userId))

  useEffect(() => {
    setFavorites(loadFavoriteGifs(userId))
    if (userId) {
      void syncFavoriteGifs(userId)
        .then((merged) => setFavorites(merged))
        .catch(() => undefined)
    }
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
