import { useCallback, useSyncExternalStore } from 'react'
import { dictionaries } from '@/i18n'
import type { Language, TranslationKey } from '@/i18n'
import { LANGUAGE_STORAGE_KEY, readLanguage } from '@/lib/preferences'

export interface UseI18nResult {
  t: (key: TranslationKey) => string
  language: Language
  setLanguage: (language: Language) => void
}

// Tek kaynak: 11 ayrı hook örneği olsa bile dil ve <html lang> birlikte değişir.
// Anahtar ve varsayılan değer preferences bootstrap katmanında; burada kopya yok.
let current = readLanguage()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return current
}

function apply(next: Language) {
  // <html lang> burada güncellenir. initPreferences aynı değeri zaten yazar;
  // eşitse listener tetikleme — aksi halde her abonent gereksiz render alır.
  document.documentElement.lang = next
  if (next === current) return

  current = next
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next)
  } catch {
    // Özel modda depolama yazılamaz; oturum içinde çalışmaya devam eder.
  }
  listeners.forEach((listener) => listener())
}

// Başka sekmede dil değişirse bu sekme de güncellenir; aynı değerde sessiz kalır.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== LANGUAGE_STORAGE_KEY || !event.newValue) return
    const v = event.newValue
    const next = v === 'en' || v === 'az' || v === 'de' || v === 'ru' ? v : 'tr'
    if (next !== current) apply(next)
  })
}

apply(current)

export function useI18n(): UseI18nResult {
  const language = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const setLanguage = useCallback((next: Language) => {
    if (next !== current) apply(next)
  }, [])
  const t = useCallback((key: TranslationKey) => dictionaries[language][key], [language])

  return { t, language, setLanguage }
}
