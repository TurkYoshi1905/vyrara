// Bakımı süren jdecked deposu tek kaynak; eski npm yolu (/2/) 404 üretiyordu.
const PRIMARY_CDN = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg'
const STORAGE_PREFIX = 'vyrara.twemoji.v2.'

const memoryCache = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()
const failedCache = new Map<string, number>()
const FAILED_TTL_MS = 5 * 60_000

/**
 * Bir Unicode emoji dizisini Twemoji dosya adına (hex codepoint) çevirir.
 * ZWJ (\u200d) yoksa varyasyon seçici (\ufe0f) kaldırılır.
 */
export function toTwemojiCodePoint(emoji: string): string {
  const hasZwj = emoji.includes('\u200d')
  const points: string[] = []
  for (const ch of emoji) {
    const cp = ch.codePointAt(0)
    if (cp === undefined) continue
    if (!hasZwj && cp === 0xfe0f) continue
    points.push(cp.toString(16))
  }
  return points.join('-')
}

function readStored(code: string): string | null {
  try {
    return sessionStorage.getItem(STORAGE_PREFIX + code)
  } catch {
    return null
  }
}

function writeStored(code: string, dataUri: string): void {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + code, dataUri)
  } catch {
    // Oturum depolaması doluysa yalnızca bellek önbelleği kullanılır.
  }
}

/** Senkron bellek / sessionStorage önbelleğinden hazır SVG data URI döndürür. */
export function getCachedTwemoji(code: string): string | null {
  const mem = memoryCache.get(code)
  if (mem) return mem
  const stored = readStored(code)
  if (stored) {
    memoryCache.set(code, stored)
    return stored
  }
  return null
}

async function fetchSvgAsDataUri(url: string): Promise<string | null> {
  const response = await fetch(url, { mode: 'cors' })
  if (!response.ok) return null
  const svgText = await response.text()
  if (!svgText.includes('<svg')) return null
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
}

/**
 * Emoji SVG'sini yalnızca bir kez CDN'den çeker ve bellek + sessionStorage'a kaydeder.
 * Sonraki tüm açılışlarda sıfır ağ isteğiyle anında döner.
 */
export function loadTwemojiSvg(code: string): Promise<string | null> {
  const cached = getCachedTwemoji(code)
  if (cached) return Promise.resolve(cached)

  const failedAt = failedCache.get(code)
  if (failedAt !== undefined && Date.now() - failedAt < FAILED_TTL_MS) {
    return Promise.resolve(null)
  }

  const pending = inflight.get(code)
  if (pending) return pending

  const promise = (async () => {
    try {
      const svg = await fetchSvgAsDataUri(`${PRIMARY_CDN}/${code}.svg`)
      if (svg) {
        memoryCache.set(code, svg)
        writeStored(code, svg)
        failedCache.delete(code)
        return svg
      }
      failedCache.set(code, Date.now())
      return null
    } catch {
      failedCache.set(code, Date.now())
      return null
    } finally {
      inflight.delete(code)
    }
  })()

  inflight.set(code, promise)
  return promise
}
