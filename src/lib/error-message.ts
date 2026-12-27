import { dictionaries } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { translateCurrent } from '@/lib/preferences'

/** Supabase/Auth'un İngilizce mesajları -> sözlük anahtarı. */
const EXACT_MESSAGES: Record<string, TranslationKey> = {
  'Invalid login credentials': 'errors.invalidCredentials',
  'Email not confirmed': 'errors.emailNotConfirmed',
  'User already registered': 'errors.alreadyRegistered',
  'Password should be at least 6 characters': 'auth.passwordMinError',
  'Unable to validate email address: invalid format': 'errors.invalidEmailFormat',
  'Error sending recovery email': 'errors.recoveryEmailFailed',
  'Error sending confirmation email': 'errors.confirmationEmailFailed',
  'Email rate limit exceeded': 'errors.emailRateLimit',
}

/**
 * Türkçe sözlüğün değerinden anahtara ters eşleme: lib katmanının fırlattığı
 * Türkçe hata metinleri, aktif dile bu yolla çevrilir (örn. 'Mesaj boş olamaz.').
 */
const TR_VALUE_TO_KEY = new Map<string, TranslationKey>()
for (const [key, value] of Object.entries(dictionaries.tr)) {
  if (!TR_VALUE_TO_KEY.has(value)) TR_VALUE_TO_KEY.set(value, key as TranslationKey)
}

export function errorMessage(error: unknown, fallback?: string): string {
  const generic = translateCurrent('errors.generic')
  if (error instanceof Error) {
    const raw = error.message.trim()
    const exactKey = EXACT_MESSAGES[raw]
    if (exactKey) return translateCurrent(exactKey)
    if (raw.startsWith('For security purposes, you can only request this after')) {
      return translateCurrent('errors.securityWait')
    }
    if (raw.toLowerCase().includes('rate limit')) {
      return translateCurrent('errors.rateLimitTooMany')
    }
    if (raw.includes('Sunucu sınırına ulaştınız')) {
      return translateCurrent('libErrors.serverLimitReached')
    }
    const trKey = TR_VALUE_TO_KEY.get(raw)
    if (trKey) return translateCurrent(trKey)
    return raw || fallback || generic
  }
  return fallback || generic
}
