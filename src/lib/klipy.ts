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

async function fetchKlipy(endpoint: string, signal?: AbortSignal): Promise<KlipyGif[]> {
  const response = await fetch(endpoint, { signal })
  if (!response.ok) {
    throw new Error('GIF listesi alınamadı.')
  }
  const json = (await response.json()) as KlipyApiResponse
  const rows = json.data?.data ?? []
  return rows.map(mapKlipyItem).filter((item): item is KlipyGif => item !== null)
}

export function fetchTrendingGifs(signal?: AbortSignal): Promise<KlipyGif[]> {
  return fetchKlipy(`${BASE_URL}/trending?page=1&per_page=24&customer_id=vyrara_web`, signal)
}

export function searchKlipyGifs(query: string, signal?: AbortSignal): Promise<KlipyGif[]> {
  const clean = query.trim()
  if (!clean) return fetchTrendingGifs(signal)
  return fetchKlipy(
    `${BASE_URL}/search?q=${encodeURIComponent(clean)}&page=1&per_page=24&customer_id=vyrara_web`,
    signal,
  )
}
