const EXACT_MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'E-posta veya şifre yanlış.',
  'Email not confirmed': 'Önce e-postanı doğrulaman gerekiyor.',
  'User already registered': 'Bu e-posta zaten kayıtlı. Giriş yapabilirsin.',
  'Password should be at least 6 characters': 'Şifre en az 8 karakter olmalı.',
  'Unable to validate email address: invalid format': 'E-posta biçimi geçersiz.',
  'Error sending recovery email':
    'Şifre sıfırlama e-postası gönderilemedi. SMTP ayarlarını kontrol edip birazdan tekrar dene.',
  'Error sending confirmation email':
    'Doğrulama e-postası gönderilemedi. Birazdan tekrar dene.',
  'Email rate limit exceeded': 'Çok fazla e-posta isteği gönderildi. Birkaç dakika sonra tekrar dene.',
}

export function errorMessage(
  error: unknown,
  fallback = 'Bir şeyler ters gitti. Tekrar dene.',
): string {
  if (error instanceof Error) {
    const raw = error.message.trim()
    if (EXACT_MESSAGES[raw]) return EXACT_MESSAGES[raw]
    if (raw.startsWith('For security purposes, you can only request this after')) {
      return 'Güvenlik nedeniyle yeni bir istek göndermeden önce biraz beklemen gerekiyor.'
    }
    if (raw.toLowerCase().includes('rate limit')) {
      return 'Çok sık istek gönderildi. Kısa bir süre bekleyip tekrar dene.'
    }
    return raw || fallback
  }
  return fallback
}
