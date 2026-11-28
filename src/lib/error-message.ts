const MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'E-posta veya şifre yanlış.',
  'Email not confirmed': 'Önce e-postanı doğrulaman gerekiyor.',
  'User already registered': 'Bu e-posta zaten kayıtlı. Giriş yapabilirsin.',
  'Password should be at least 6 characters': 'Şifre en az 8 karakter olmalı.',
  'Unable to validate email address: invalid format': 'E-posta biçimi geçersiz.',
  'For security purposes, you can only request this after': 'Biraz bekleyip tekrar dene.',
}

export function errorMessage(
  error: unknown,
  fallback = 'Bir şeyler ters gitti. Tekrar dene.',
): string {
  if (error instanceof Error) return MESSAGES[error.message] ?? error.message
  return fallback
}
