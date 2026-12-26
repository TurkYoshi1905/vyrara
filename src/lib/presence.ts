import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { effectivePresence } from '@/lib/status'
import type { EffectivePresence, PresenceSessionLike } from '@/lib/status'
import type { MemberStatus } from '@/types/workspace'

const CHUNK = 150

function chunked<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

interface SessionRow extends PresenceSessionLike {
  user_id: string
}

interface ManualRow {
  id: string
  status: MemberStatus
}

/**
 * Verilen kullanıcıların etkili presence durumunu hesaplar.
 * Manuel durum profillerden, canlılık presence_sessions satırlarından gelir;
 * süresi dolmuş oturumlar çevrimdışı sayılır.
 */
export async function loadEffectivePresence(
  userIds: string[],
): Promise<Map<string, EffectivePresence>> {
  const result = new Map<string, EffectivePresence>()
  if (!isSupabaseConfigured || userIds.length === 0) return result

  const unique = Array.from(new Set(userIds))
  const manualById = new Map<string, MemberStatus>()
  const sessionsByUser = new Map<string, PresenceSessionLike[]>()

  const chunks = chunked(unique, CHUNK)
  const [profileResults, sessionResults] = await Promise.all([
    Promise.all(
      chunks.map((ids) =>
        supabase.from('profiles').select('id, status').in('id', ids),
      ),
    ),
    Promise.all(
      chunks.map((ids) =>
        supabase
          .from('presence_sessions')
          .select('user_id, activity, last_device, last_seen_at, expires_at')
          .in('user_id', ids)
          .gt('expires_at', new Date().toISOString())
          .order('last_seen_at', { ascending: false }),
      ),
    ),
  ])

  for (const res of profileResults) {
    if (res.error) throw res.error
    for (const row of (res.data ?? []) as ManualRow[]) manualById.set(row.id, row.status)
  }
  for (const res of sessionResults) {
    if (res.error) throw res.error
    for (const row of (res.data ?? []) as SessionRow[]) {
      const list = sessionsByUser.get(row.user_id) ?? []
      list.push(row)
      sessionsByUser.set(row.user_id, list)
    }
  }

  for (const userId of unique) {
    const manual = manualById.get(userId) ?? 'invisible'
    result.set(userId, effectivePresence(manual, sessionsByUser.get(userId) ?? []))
  }
  return result
}
