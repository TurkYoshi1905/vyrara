import type { Session } from '@supabase/supabase-js'
import { translateCurrent } from '@/lib/preferences'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/profile'

export interface SavedAccount {
  id: string
  email: string
  username: string
  display_name: string
  avatar_url: string | null
  access_token: string
  refresh_token: string
  updated_at: number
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
    throw new Error('Bu hesabın oturumu sona ermiş. Lütfen tekrar giriş yaparak ekle.')
  }
  rememberAccount(data.session, null)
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
