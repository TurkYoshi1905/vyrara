import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { MemberStatus } from '@/types/workspace'

export interface FriendView {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  status: MemberStatus
}

export interface RequestView {
  id: string
  user_id: string
  display_name: string
  username: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
}

export interface DmMessage {
  id: string
  dm_channel_id: string
  author_id: string
  content: string
  created_at: string
  edited_at: string | null
}

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Bu işlem için Supabase bağlantısı gerekli.')
}

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a]
}

const PROFILE_FIELDS = 'id, display_name, username, avatar_url, status'

export async function loadFriends(userId: string): Promise<FriendView[]> {
  requireConfigured()
  const { data: links, error } = await supabase
    .from('friendships')
    .select('user_a, user_b')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
  if (error) throw error

  const otherIds = (links ?? []).map((link) => (link.user_a === userId ? link.user_b : link.user_a))
  if (otherIds.length === 0) return []

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .in('id', otherIds)
  if (profileError) throw profileError
  return (profiles ?? []) as FriendView[]
}

export async function loadRequests(userId: string): Promise<RequestView[]> {
  requireConfigured()
  const { data: rows, error } = await supabase
    .from('friend_requests')
    .select('id, requester_id, status, created_at')
    .eq('addressee_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
  if (error) throw error
  if (!rows?.length) return []

  const ids = rows.map((row) => row.requester_id)
  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .in('id', ids)
  if (profileError) throw profileError

  const byId = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
  return rows.map((row) => {
    const profile = byId.get(row.requester_id)
    return {
      id: row.id,
      user_id: row.requester_id,
      display_name: profile?.display_name ?? 'Üye',
      username: profile?.username ?? 'uye',
      status: row.status as RequestView['status'],
      created_at: row.created_at,
    }
  })
}

export async function sendFriendRequest(fromId: string, username: string): Promise<void> {
  requireConfigured()
  const clean = username.trim().toLowerCase().replace(/^@/, '')
  if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
    throw new Error('Kullanıcı adı 3-20 karakter; küçük harf, sayı ve _ olabilir.')
  }
  const { data: target, error: lookupError } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', clean)
    .maybeSingle()
  if (lookupError) throw lookupError
  if (!target) throw new Error('Bu kullanıcı adı bulunamadı.')
  if (target.id === fromId) throw new Error('Kendine arkadaş isteği gönderemezsin.')

  const { error } = await supabase.from('friend_requests').insert({
    requester_id: fromId,
    addressee_id: target.id,
  })
  if (error) {
    if (error.code === '23505') throw new Error('Bu istek zaten var.')
    throw error
  }
}

export async function respondFriendRequest(
  requestId: string,
  fromId: string,
  otherId: string,
  accept: boolean,
): Promise<void> {
  requireConfigured()
  const { error: updateError } = await supabase
    .from('friend_requests')
    .update({ status: accept ? 'accepted' : 'rejected' })
    .eq('id', requestId)
  if (updateError) throw updateError
  if (!accept) return

  const [userA, userB] = orderedPair(fromId, otherId)
  const { error: friendError } = await supabase
    .from('friendships')
    .upsert({ user_a: userA, user_b: userB }, { onConflict: 'user_a,user_b' })
  if (friendError) throw friendError

  const { error: dmError } = await supabase
    .from('dm_channels')
    .upsert({ user_a: userA, user_b: userB }, { onConflict: 'user_a,user_b' })
  if (dmError) throw dmError
}

export async function removeFriend(fromId: string, otherId: string): Promise<void> {
  requireConfigured()
  const [userA, userB] = orderedPair(fromId, otherId)
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('user_a', userA)
    .eq('user_b', userB)
  if (error) throw error
}

export async function ensureDmChannel(fromId: string, otherId: string): Promise<string> {
  requireConfigured()
  const [userA, userB] = orderedPair(fromId, otherId)
  const { data: existing, error: selectError } = await supabase
    .from('dm_channels')
    .select('id')
    .eq('user_a', userA)
    .eq('user_b', userB)
    .maybeSingle()
  if (selectError) throw selectError
  if (existing) return existing.id

  const { data: created, error: insertError } = await supabase
    .from('dm_channels')
    .insert({ user_a: userA, user_b: userB })
    .select('id')
    .single()
  if (insertError) throw insertError
  return created.id
}

export async function loadDmMessages(dmId: string): Promise<DmMessage[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('dm_messages')
    .select('id, dm_channel_id, author_id, content, created_at, edited_at')
    .eq('dm_channel_id', dmId)
    .order('created_at', { ascending: true })
    .limit(200)
  if (error) throw error
  return (data ?? []) as DmMessage[]
}

export async function sendDmMessage(
  dmId: string,
  authorId: string,
  content: string,
): Promise<DmMessage> {
  requireConfigured()
  const clean = content.trim()
  if (!clean) throw new Error('Mesaj boş olamaz.')
  if (clean.length > 4000) throw new Error('Mesaj en fazla 4000 karakter olabilir.')
  const { data, error } = await supabase
    .from('dm_messages')
    .insert({ dm_channel_id: dmId, author_id: authorId, content: clean })
    .select('id, dm_channel_id, author_id, content, created_at, edited_at')
    .single()
  if (error) throw error
  return data as DmMessage
}

export function subscribeDmMessages(
  dmId: string,
  onMessage: (message: DmMessage) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined
  const channel = supabase
    .channel(`vyrara-dm:${dmId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'dm_messages',
        filter: `dm_channel_id=eq.${dmId}`,
      },
      (payload) => onMessage(payload.new as DmMessage),
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

export function makeInviteCode(): string {
  const bytes = new Uint8Array(10)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length] ?? 'A').join('')
}

export async function createInvite(serverId: string, userId: string): Promise<string> {
  requireConfigured()
  const code = makeInviteCode()
  const { error } = await supabase
    .from('server_invites')
    .insert({ code, server_id: serverId, created_by: userId })
  if (error) throw error
  return code
}

export async function getInviteServer(code: string): Promise<string | null> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_invites')
    .select('server_id')
    .eq('code', code)
    .maybeSingle()
  if (error) throw error
  return data?.server_id ?? null
}

export async function joinServer(serverId: string, userId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_members')
    .upsert(
      { server_id: serverId, user_id: userId, role: 'member' },
      { onConflict: 'server_id,user_id' },
    )
  if (error) throw error
}
