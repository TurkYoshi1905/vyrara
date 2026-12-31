import { dictionaries } from '@/i18n'
import type { Language, TranslationKey } from '@/i18n'

const THEME_KEY = 'vyrara.theme'
const DENSITY_KEY = 'vyrara.density'
const REDUCE_MOTION_KEY = 'vyrara.reduceMotion'
const FONT_SCALE_KEY = 'vyrara.fontScale'
const SOUND_KEY = 'vyrara.soundEnabled'
const TIME_FORMAT_KEY = 'vyrara.timeFormat'
const CHANNELS_WIDTH_KEY = 'vyrara.channelsWidth'
const SNOW_KEY = 'vyrara.snow'
export const CHANNELS_WIDTH_MIN = 220
export const CHANNELS_WIDTH_MAX = 420
export const CHANNELS_WIDTH_DEFAULT = 248
export const LANGUAGE_STORAGE_KEY = 'vyrara.language'
export const DEFAULT_LANGUAGE: Language = 'tr'

export type FontScale = 'sm' | 'md' | 'lg'
export type TimeFormat = '24h' | '12h'
export type ThemeId = 'dark' | 'light' | 'crimson' | 'amber' | 'emerald' | 'azure' | 'rose' | 'violet'
export const THEME_IDS: readonly ThemeId[] = [
  'dark',
  'light',
  'crimson',
  'amber',
  'emerald',
  'azure',
  'rose',
  'violet',
]

const THEME_COLORS: Record<ThemeId, string> = {
  dark: '#0b0e12',
  light: '#f5f7fa',
  crimson: '#0a0608',
  amber: '#0c0906',
  emerald: '#060b09',
  azure: '#070a10',
  rose: '#0b0609',
  violet: '#08070d',
}

function isThemeId(value: string | null): value is ThemeId {
  return value !== null && (THEME_IDS as readonly string[]).includes(value)
}

function updateThemeColorMeta(theme: ThemeId): void {
  if (typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLORS[theme])
}

export function readTheme(): ThemeId {
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    return isThemeId(stored) ? stored : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyTheme(theme: ThemeId): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // yoksay
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
    updateThemeColorMeta(theme)
  }
}

export function readSnowEnabled(): boolean {
  try {
    const stored = window.localStorage.getItem(SNOW_KEY)
    if (stored === '1') return true
    if (stored === '0') return false
    const month = new Date().getMonth()
    if (month !== 11 && month !== 0) return false
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return false
    }
    return window.localStorage.getItem(REDUCE_MOTION_KEY) !== 'true'
  } catch {
    return false
  }
}

export function writeSnowEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SNOW_KEY, enabled ? '1' : '0')
  } catch {
    // yoksay
  }
}

/**
 * Dil tek kaynaktan okunur: bootstrap ve useI18n aynı anahtarı, aynı doğrulamayı kullanır.
 */
export function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return stored === 'tr' || stored === 'en' || stored === 'az' || stored === 'de' || stored === 'ru'
      ? stored
      : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

/** React dışı katmanlarda (lib hata mesajları vb.) geçerli dili sözlükten okur. */
export function translateCurrent(key: TranslationKey): string {
  return dictionaries[readLanguage()][key]
}

export function readFontScale(): FontScale {
  try {
    const val = window.localStorage.getItem(FONT_SCALE_KEY)
    return val === 'sm' || val === 'lg' ? val : 'md'
  } catch {
    return 'md'
  }
}

export function applyFontScale(scale: FontScale): void {
  try {
    window.localStorage.setItem(FONT_SCALE_KEY, scale)
  } catch {
    // yoksay
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.fontScale = scale
  }
}

export function readSoundEnabled(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'false'
  } catch {
    return true
  }
}

export function writeSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, String(enabled))
  } catch {
    // yoksay
  }
}

export function readTimeFormat(): TimeFormat {
  try {
    return window.localStorage.getItem(TIME_FORMAT_KEY) === '12h' ? '12h' : '24h'
  } catch {
    return '24h'
  }
}

export function writeTimeFormat(format: TimeFormat): void {
  try {
    window.localStorage.setItem(TIME_FORMAT_KEY, format)
  } catch {
    // yoksay
  }
}

/** Kanal listesi genişliği: 220-420px, ekran daraldıkça sohbet alanına yer bırakır. */
export function clampChannelsWidth(width: number, viewportWidth: number): number {
  const maxByViewport =
    viewportWidth <= 768
      ? CHANNELS_WIDTH_DEFAULT
      : Math.min(CHANNELS_WIDTH_MAX, Math.max(CHANNELS_WIDTH_MIN, viewportWidth - 372))
  return Math.round(Math.min(Math.max(width, CHANNELS_WIDTH_MIN), maxByViewport))
}

export function readChannelsWidth(): number | null {
  try {
    const raw = window.localStorage.getItem(CHANNELS_WIDTH_KEY)
    const parsed = raw === null ? NaN : Number(raw)
    return Number.isFinite(parsed) && parsed >= CHANNELS_WIDTH_MIN && parsed <= CHANNELS_WIDTH_MAX
      ? parsed
      : null
  } catch {
    return null
  }
}

export function writeChannelsWidth(width: number | null): void {
  try {
    if (width === null) {
      window.localStorage.removeItem(CHANNELS_WIDTH_KEY)
      document.documentElement.style.removeProperty('--channels-w')
    } else {
      window.localStorage.setItem(CHANNELS_WIDTH_KEY, String(Math.round(width)))
    }
  } catch {
    // yoksay
  }
}

/** Harici ses dosyası gerektirmeden yumuşak Web Audio test/bildirim sesi çalar. */
export function playSoftNotificationChime(): void {
  if (!readSoundEnabled() || typeof window === 'undefined') return
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.09)
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.19)
    window.setTimeout(() => void ctx.close(), 300)
  } catch {
    // Ses bağlamı engellendiyse yoksayılır.
  }
}

/**
 * Tercihleri React ağacından önce, bir kez DOM'a uygular.
 */
export function initPreferences(): void {
  if (typeof document === 'undefined') return

  let theme: ThemeId = 'dark'
  let density = 'comfortable'
  let reduceMotion = false
  let fontScale: FontScale = 'md'
  let language: Language = DEFAULT_LANGUAGE

  try {
    const storage = window.localStorage
    theme = readTheme()
    density = storage.getItem(DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable'
    reduceMotion = storage.getItem(REDUCE_MOTION_KEY) === 'true'
    fontScale = readFontScale()
    language = readLanguage()
  } catch {
    // Depolama kapalıysa varsayılan değerlerle devam.
  }

  const root = document.documentElement
  root.dataset.theme = theme
  updateThemeColorMeta(theme)
  root.dataset.density = density
  root.dataset.reduceMotion = String(reduceMotion)
  root.dataset.fontScale = fontScale
  root.lang = language

  const storedWidth = readChannelsWidth()
  if (storedWidth !== null) {
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440
    root.style.setProperty('--channels-w', `${clampChannelsWidth(storedWidth, viewportWidth)}px`)
  }
}
