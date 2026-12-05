export interface KlipyGif {
  id: string
  title: string
  previewUrl: string
  url: string
}

const KLIPY_API_KEY =
  import.meta.env.VITE_KLIPY_API_KEY ||
  '8F6gHFjaT4g91LehdqLEVgD094VWHBaptWqy4dpzNaccIaFqRKCvr3pzAJ1vsgFz'

const BASE_URL = `https://api.klipy.com/api/v1/${KLIPY_API_KEY}/gifs`

let lastTrendingPage = 0

interface KlipyMediaVariant {
  gif?: { url?: string }
  webp?: { url?: string }
  mp4?: { url?: string }
}

interface KlipyRawItem {
  id?: string | number
  slug?: string
  title?: string
  file?: {
    hd?: KlipyMediaVariant
    md?: KlipyMediaVariant
    sm?: KlipyMediaVariant
    xs?: KlipyMediaVariant
  }
}

interface KlipyApiResponse {
  result?: boolean
  data?: {
    data?: KlipyRawItem[]
  }
}

function mapKlipyItem(item: KlipyRawItem): KlipyGif | null {
  const f = item.file
  const fullUrl =
    f?.hd?.gif?.url ||
    f?.md?.gif?.url ||
    f?.sm?.gif?.url ||
    f?.hd?.webp?.url ||
    f?.md?.webp?.url
  const previewUrl =
    f?.sm?.webp?.url ||
    f?.xs?.webp?.url ||
    f?.sm?.gif?.url ||
    f?.md?.gif?.url ||
    fullUrl
  if (!fullUrl || !previewUrl) return null
  return {
    id: String(item.id ?? item.slug ?? fullUrl),
    title: item.title?.trim() || 'GIF',
    previewUrl,
    url: fullUrl,
  }
}

function shuffleItems<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function nextRandomPage(maxPage = 6): number {
  const candidates: number[] = []
  for (let page = 1; page <= maxPage; page += 1) {
    if (page !== lastTrendingPage) candidates.push(page)
  }
  const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? 1
  lastTrendingPage = picked
  return picked
}

async function fetchKlipy(endpoint: string, signal?: AbortSignal): Promise<KlipyGif[]> {
  const response = await fetch(endpoint, { signal })
  if (!response.ok) {
    throw new Error('GIF listesi alınamadı.')
  }
  const json = (await response.json()) as KlipyApiResponse
  const rows = json.data?.data ?? []
  return rows.map(mapKlipyItem).filter((item): item is KlipyGif => item !== null)
}

export async function fetchTrendingGifs(signal?: AbortSignal): Promise<KlipyGif[]> {
  const page = nextRandomPage(6)
  const items = await fetchKlipy(
    `${BASE_URL}/trending?page=${page}&per_page=24&customer_id=vyrara_web`,
    signal,
  )
  if (items.length > 0) return shuffleItems(items)
  // Seçilen sayfa boş dönerse 1. sayfaya güvenli geri dönüş
  const fallback = await fetchKlipy(
    `${BASE_URL}/trending?page=1&per_page=24&customer_id=vyrara_web`,
    signal,
  )
  return shuffleItems(fallback)
}

export function searchKlipyGifs(query: string, signal?: AbortSignal): Promise<KlipyGif[]> {
  const clean = query.trim()
  if (!clean) return fetchTrendingGifs(signal)
  return fetchKlipy(
    `${BASE_URL}/search?q=${encodeURIComponent(clean)}&page=1&per_page=24&customer_id=vyrara_web`,
    signal,
  )
}
