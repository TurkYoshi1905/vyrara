import { az } from './az'
import { en } from './en'
import { tr } from './tr'

/** Tek sözlük kaynağı. Dil eklemek buraya ve Language tipine dokunmayı gerektirir. */
export const dictionaries = { tr, en, az }

export type Language = 'tr' | 'en' | 'az'

/** Türkçe sözlük tüm anahtarların kaynağı; diğer sözlükler bu anahtarları derleme zamanında karşılar. */
export type TranslationKey = keyof typeof tr
