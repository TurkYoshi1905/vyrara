import { isAndroidTauri } from '@/lib/platform'

interface DownloadBridge {
  download: (url: string, fileName: string, sizeLabel: string) => void
}

/**
 * Medyayı cihazın yerel depolamasına indirir.
 * Tauri Android'de DownloadManager köprüsü; diğer platformlarda blob indirmesi,
 * izin yoksa yeni sekmede açar.
 */
export async function downloadMedia(
  url: string,
  suggestedName?: string,
  sizeLabel?: string,
): Promise<void> {
  const fileName = safeFileName(url, suggestedName)

  if (isAndroidTauri()) {
    const bridge = (window as unknown as { VyraraDownloads?: DownloadBridge }).VyraraDownloads
    if (bridge) {
      bridge.download(url, fileName, sizeLabel ?? '')
      return
    }
  }

  try {
    const response = await fetch(url, { mode: 'cors' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    try {
      const anchor = document.createElement('a')
      anchor.href = objectUrl
      anchor.download = fileName
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000)
    }
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

function safeFileName(url: string, suggestedName?: string): string {
  const fromUrl = (() => {
    try {
      const parsed = new URL(url)
      const last = parsed.pathname.split('/').filter(Boolean).pop() ?? ''
      return decodeURIComponent(last)
    } catch {
      return ''
    }
  })()

  const raw = (suggestedName?.trim() || fromUrl || 'vyrara-medya').replace(/[\\/:*?"<>|]/g, '-')
  const withExt = /\.[a-z0-9]{2,5}$/i.test(raw) ? raw : `${raw}${extensionFromUrl(url)}`
  return withExt.slice(0, 120)
}

function extensionFromUrl(url: string): string {
  const match = url.split('?')[0].match(/(\.[a-z0-9]{2,5})$/i)
  if (match) return match[1].toLowerCase()
  try {
    const type = new URL(url).searchParams.get('format') ?? ''
    if (/^[a-z0-9]{2,5}$/i.test(type)) return `.${type.toLowerCase()}`
  } catch {
    // yoksay
  }
  return '.bin'
}
