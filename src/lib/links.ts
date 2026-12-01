export interface TextSegment {
  type: 'text'
  value: string
}

export interface LinkSegment {
  type: 'link'
  url: string
  label: string
}

export type MessageSegment = TextSegment | LinkSegment

export interface LinkPreviewData {
  url: string
  hostname: string
  title: string
  description: string | null
  image: string | null
}

const URL_REGEX = /https?:\/\/[^\s<>"'`]+/gi
const TRAILING_PUNCTUATION = /[.,!?;:)\]]+$/

const previewCache = new Map<string, Promise<LinkPreviewData>>()

function normalizeUrl(raw: string): { url: string; trailing: string } | null {
  const match = raw.match(TRAILING_PUNCTUATION)
  const trailing = match ? match[0] : ''
  const cleaned = trailing ? raw.slice(0, -trailing.length) : raw

  try {
    const parsed = new URL(cleaned)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return { url: parsed.toString(), trailing }
  } catch {
    return null
  }
}

export function splitMessageLinks(content: string): MessageSegment[] {
  const segments: MessageSegment[] = []
  let lastIndex = 0

  for (const match of content.matchAll(URL_REGEX)) {
    const start = match.index ?? 0
    const raw = match[0]
    const normalized = normalizeUrl(raw)
    if (!normalized) continue

    if (start > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, start) })
    }

    const label = normalized.trailing ? raw.slice(0, -normalized.trailing.length) : raw
    segments.push({ type: 'link', url: normalized.url, label })

    if (normalized.trailing) {
      segments.push({ type: 'text', value: normalized.trailing })
    }

    lastIndex = start + raw.length
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: content }]
}

export function extractUniqueUrls(content: string, limit = 2): string[] {
  const seen = new Set<string>()
  for (const segment of splitMessageLinks(content)) {
    if (segment.type === 'link') {
      seen.add(segment.url)
      if (seen.size >= limit) break
    }
  }
  return Array.from(seen)
}

function fallbackPreview(url: string): LinkPreviewData {
  try {
    const parsed = new URL(url)
    const hostname = parsed.hostname.replace(/^www\./, '')
    return {
      url,
      hostname,
      title: hostname,
      description: parsed.pathname !== '/' ? `${hostname}${parsed.pathname}` : url,
      image: null,
    }
  } catch {
    return {
      url,
      hostname: 'link',
      title: url,
      description: null,
      image: null,
    }
  }
}

interface MicrolinkResponse {
  status?: string
  data?: {
    title?: string
    description?: string
    image?: { url?: string } | null
    logo?: { url?: string } | null
    publisher?: string
  }
}

export function fetchLinkPreview(url: string): Promise<LinkPreviewData> {
  const existing = previewCache.get(url)
  if (existing) return existing

  const fallback = fallbackPreview(url)

  const pending = (async (): Promise<LinkPreviewData> => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 3500)
    try {
      const response = await fetch(
        `https://api.microlink.io/?url=${encodeURIComponent(url)}`,
        { signal: controller.signal },
      )
      if (!response.ok) return fallback
      const json = (await response.json()) as MicrolinkResponse
      if (json.status !== 'success' || !json.data) return fallback

      const title = json.data.title?.trim() || fallback.title
      const description = json.data.description?.trim() || fallback.description
      const image = json.data.image?.url || json.data.logo?.url || null

      return {
        url,
        hostname: json.data.publisher?.trim() || fallback.hostname,
        title,
        description,
        image,
      }
    } catch {
      return fallback
    } finally {
      window.clearTimeout(timer)
    }
  })()

  previewCache.set(url, pending)
  return pending
}
