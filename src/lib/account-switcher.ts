import { createClient } from '@supabase/supabase-js'
import type { Session } from '@supabase/supabase-js'
import { translateCurrent } from '@/lib/preferences'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from '@/lib/supabase'
import type { Profile } from '@/types/profile'

export const ACCOUNT_EXPIRED_CODE = 'vyrara.accountExpired'

export interface SavedAccount {
  id: string
  email: string
  username: string
  display_name: string
  avatar_url: string | null
  access_token: string
  refresh_token: string
  updated_at: number
  expires_at: number | null
}

const STORAGE_KEY = 'vyrara.saved_accounts.v1'

export function loadSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedAccount =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedAccount).id === 'string' &&
        typeof (item as SavedAccount).refresh_token === 'string',
    )
  } catch {
    return []
  }
}

function writeSavedAccounts(accounts: SavedAccount[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts))
  } catch {
    // Depolama doluysa sessizce yoksayılır.
  }
}

export function rememberAccount(session: Session | null, profile: Profile | null): void {
  if (!session?.user || !session.refresh_token) return
  const accounts = loadSavedAccounts()
  const existing = accounts.find((item) => item.id === session.user.id)
  const entry: SavedAccount = {
    id: session.user.id,
    email: session.user.email ?? existing?.email ?? '',
    username: profile?.username ?? existing?.username ?? 'uye',
    display_name: profile?.display_name ?? existing?.display_name ?? session.user.email ?? translateCurrent('common.member'),
    avatar_url: profile?.avatar_url ?? existing?.avatar_url ?? null,
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    updated_at: Date.now(),
    expires_at: session.expires_at ? session.expires_at * 1000 : null,
  }
  const next = [entry, ...accounts.filter((item) => item.id !== entry.id)].slice(0, 6)
  writeSavedAccounts(next)
}

export function removeSavedAccount(accountId: string): SavedAccount[] {
  const next = loadSavedAccounts().filter((item) => item.id !== accountId)
  writeSavedAccounts(next)
  return next
}

export async function switchToSavedAccount(account: SavedAccount): Promise<void> {
  const { data, error } = await supabase.auth.setSession({
    access_token: account.access_token,
    refresh_token: account.refresh_token,
  })
  if (error || !data.session) {
    removeSavedAccount(account.id)
    throw new Error(ACCOUNT_EXPIRED_CODE)
  }
  rememberAccount(data.session, null)
}

/**
 * Aktif olmayan kayıtlı hesapları izole client ile doğrular; refresh token'ı
 * reddedilenler listeden silinir. Ana oturuma dokunmaz.
 */
export async function validateSavedAccounts(activeAccountId: string | null): Promise<SavedAccount[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return loadSavedAccounts()
  const accounts = loadSavedAccounts().filter((item) => item.id !== activeAccountId)
  if (accounts.length === 0) return loadSavedAccounts()
  const isolated = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `vyrara-validate-${Date.now()}` },
  })
  let remaining = loadSavedAccounts()
  for (const account of accounts) {
    try {
      const { data, error } = await isolated.auth.setSession({
        access_token: account.access_token,
        refresh_token: account.refresh_token,
      })
      if (error || !data.session) {
        const message = (error?.message ?? '').toLowerCase()
        const permanent =
          message.includes('refresh') ||
          message.includes('invalid') ||
          message.includes('expired') ||
          message.includes('revoked') ||
          message.includes('not found')
        if (permanent || !error) {
          remaining = remaining.filter((item) => item.id !== account.id)
        }
      } else {
        const refreshed = data.session
        remaining = remaining.map((item) =>
          item.id === account.id
            ? {
                ...item,
                access_token: refreshed.access_token,
                refresh_token: refreshed.refresh_token,
                expires_at: refreshed.expires_at ? refreshed.expires_at * 1000 : item.expires_at ?? null,
                updated_at: Date.now(),
              }
            : item,
        )
      }
    } catch {
      // Ağ hatası: hesap silinmez, sonraki açılışta yeniden denenir.
    }
  }
  await isolated.auth.signOut().catch(() => undefined)
  writeSavedAccounts(remaining)
  return remaining
}

export async function addAndSwitchAccount(email: string, password: string): Promise<void> {
  const { data: current } = await supabase.auth.getSession()
  if (current.session) rememberAccount(current.session, null)

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
  if (!data.session) throw new Error('Oturum başlatılamadı.')
  rememberAccount(data.session, null)
}
