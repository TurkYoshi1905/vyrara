import { az } from './az'
import { de } from './de'
import { en } from './en'
import { ru } from './ru'
import { tr } from './tr'

/** Tek sözlük kaynağı. Dil eklemek buraya ve Language tipine dokunmayı gerektirir. */
export const dictionaries = { tr, en, az, de, ru }

export type Language = 'tr' | 'en' | 'az' | 'de' | 'ru'

/** Türkçe sözlük tüm anahtarların kaynağı; diğer sözlükler bu anahtarları derleme zamanında karşılar. */
export type TranslationKey = keyof typeof tr
