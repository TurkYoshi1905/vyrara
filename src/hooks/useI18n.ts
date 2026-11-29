import { useCallback, useSyncExternalStore } from 'react'
import { dictionaries } from '@/i18n'
import type { Language, TranslationKey } from '@/i18n'

const STORAGE_KEY = 'vyrara.language'
const DEFAULT_LANGUAGE: Language = 'tr'

export interface UseI18nResult {
  t: (key: TranslationKey) => string
  language: Language
  setLanguage: (language: Language) => void
}

function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'tr' || stored === 'en' ? stored : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

// Tek kaynak: 11 ayrı hook örneği olsa bile dil ve <html lang> birlikte değişir.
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
  current = next
  document.documentElement.lang = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Özel modda depolama yazılamaz; oturum içinde çalışmaya devam eder.
  }
  listeners.forEach((listener) => listener())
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
