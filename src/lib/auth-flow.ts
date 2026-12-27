/** Auth akışının tek rota kaynağı. Başka dosyaya rota yolu kopyalanmaz. */
export const AUTH_ROUTES = {
  login: '/login',
  register: '/register',
  verify: '/verify-email',
  callback: '/auth/callback',
  forgot: '/forgot-password',
  reset: '/reset-password',
  app: '/app',
  banned: '/banned',
} as const

const VERIFY_CHANNEL_NAME = 'vyrara-email-verified'
const VERIFY_STORAGE_KEY = 'vyrara:email-verified-at'

/**
 * E-posta doğrulama ve şifre sıfırlama linklerinin dönüş adresi.
 * Yalnızca tarayıcıda, submit anında çağrılır; modül seviyesinde `window` yoktur.
 */
export function emailRedirectUrl(path: string): string {
  return window.location.origin + path
}

export function isUnconfirmedEmailError(cause: unknown): boolean {
  if (!(cause instanceof Error)) return false
  const msg = cause.message.toLowerCase()
  return msg.includes('email not confirmed') || msg.includes('not confirmed')
}

export function notifyEmailVerified(): void {
  try {
    localStorage.setItem(VERIFY_STORAGE_KEY, String(Date.now()))
  } catch {
    // Depolama erişimi kapalıysa yoksayılır.
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(VERIFY_CHANNEL_NAME)
      channel.postMessage({ verified: true, at: Date.now() })
      channel.close()
    } catch {
      // BroadcastChannel desteklenmiyorsa yoksayılır.
    }
  }
}

export function subscribeEmailVerified(onVerified: () => void): () => void {
  let channel: BroadcastChannel | null = null

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(VERIFY_CHANNEL_NAME)
      channel.onmessage = () => onVerified()
    } catch {
      channel = null
    }
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === VERIFY_STORAGE_KEY) onVerified()
  }

  window.addEventListener('storage', handleStorage)

  return () => {
    window.removeEventListener('storage', handleStorage)
    channel?.close()
  }
}
