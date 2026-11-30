import type { Language } from '@/i18n'

const THEME_KEY = 'vyrara.theme'
const DENSITY_KEY = 'vyrara.density'
const REDUCE_MOTION_KEY = 'vyrara.reduceMotion'
export const LANGUAGE_STORAGE_KEY = 'vyrara.language'
export const DEFAULT_LANGUAGE: Language = 'tr'

/**
 * Dil tek kaynaktan okunur: bootstrap ve useI18n aynı anahtarı, aynı doğrulamayı kullanır.
 */
export function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return stored === 'tr' || stored === 'en' ? stored : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

/**
 * Tercihleri React ağacından önce, bir kez DOM'a uygular.
 *
 * localStorage tek sefer okunur; state tutmaz, abonelik kurmaz, listener tetiklemez.
 * StrictMode çift render'ı, visibilitychange veya yeniden render sonrası tekrar çalışmaz.
 * Böylece tercih yazımı oturum/hydrate akışını yeniden tetiklemez.
 */
export function initPreferences(): void {
  if (typeof document === 'undefined') return

  let theme = 'dark'
  let density = 'comfortable'
  let reduceMotion = false
  let language: Language = DEFAULT_LANGUAGE

  try {
    const storage = window.localStorage
    theme = storage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
    density = storage.getItem(DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable'
    reduceMotion = storage.getItem(REDUCE_MOTION_KEY) === 'true'
    language = readLanguage()
  } catch {
    // Depolama kapalıysa (özel mod / gizlilik) varsayılan değerlerle devam.
  }

  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.density = density
  root.dataset.reduceMotion = String(reduceMotion)
  root.lang = language
}
