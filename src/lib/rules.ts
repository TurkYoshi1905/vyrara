import { supabase } from '@/lib/supabase'

export const RULES_VERSION = '0.1.0'
const VISITED_KEY = `vyrara.rules.visited.${RULES_VERSION}`
const PENDING_EMAIL_KEY = 'vyrara.rules.pending_email'
const CHANNEL_NAME = 'vyrara-rules-visited'

export function markRulesVisited(): void {
  try {
    localStorage.setItem(VISITED_KEY, String(Date.now()))
  } catch {
    // Depolama kapalıysa yoksayılır.
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      ch.postMessage({ visited: true })
      ch.close()
    } catch {
      // yoksay
    }
  }
}

export function hasVisitedRules(): boolean {
  try {
    return Boolean(localStorage.getItem(VISITED_KEY))
  } catch {
    return false
  }
}

export function subscribeRulesVisited(onVisited: () => void): () => void {
  let ch: BroadcastChannel | null = null
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      ch = new BroadcastChannel(CHANNEL_NAME)
      ch.onmessage = () => onVisited()
    } catch {
      ch = null
    }
  }
  function onStorage(event: StorageEvent) {
    if (event.key === VISITED_KEY) onVisited()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('storage', onStorage)
    ch?.close()
  }
}

export function markPendingRulesAccepted(email: string): void {
  try {
    localStorage.setItem(PENDING_EMAIL_KEY, email.trim().toLowerCase())
  } catch {
    // yoksay
  }
}

export function consumePendingRulesAccepted(email?: string | null): boolean {
  if (!email) return false
  try {
    const saved = localStorage.getItem(PENDING_EMAIL_KEY)
    if (saved && saved === email.trim().toLowerCase()) {
      localStorage.removeItem(PENDING_EMAIL_KEY)
      return true
    }
  } catch {
    // yoksay
  }
  return false
}

export async function acceptPlatformRules(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({
      rules_accepted_at: new Date().toISOString(),
      rules_version: RULES_VERSION,
    })
    .eq('id', userId)
  if (error) throw error
}
