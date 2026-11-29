import { en } from './en'
import { tr } from './tr'

/** Tek sözlük kaynağı. Dil eklemek buraya ve Language tipine dokunmayı gerektirir. */
export const dictionaries = { tr, en }

export type Language = 'tr' | 'en'

/** Türkçe sözlük tüm anahtarların kaynağı; en.ts bu anahtarları derleme zamanında karşılar. */
export type TranslationKey = keyof typeof tr
