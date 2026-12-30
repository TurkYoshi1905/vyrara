import {
  decryptDmEnvelope,
  encryptDmText,
  ensureMyDeviceKey,
  memberUserIdsForChannel,
} from '@/lib/e2ee'
import { loadEffectivePresence } from '@/lib/presence'
import { translateCurrent } from '@/lib/preferences'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { MemberStatus } from '@/types/workspace'

export interface FriendView {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  banner_url?: string | null
  bio?: string | null
  created_at?: string
  status: MemberStatus
  last_device?: 'desktop' | 'mobile' | null
}

export interface RequestView {
  id: string
  user_id: string
  display_name: string
  username: string
  avatar_url: string | null
  /** İstek sahibinin profil durumu; rozet bu alanı kullanır, istek durumuyla karışmaz. */
  memberStatus: MemberStatus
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
  /** Çözüldükten sonra daima null; şifreli satır yalnızca içeride taşınır. */
  enc_envelope?: string | null
  /** Bu cihaz zarfı açamadıysa true ve content boştur. */
  undecryptable?: boolean
}

/** Gömülü select'in alan alan karşılığı. `any` sınırı burada kapanır. */
interface ProfileProjection {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  banner_url?: string | null
  bio?: string | null
  created_at?: string
  status: MemberStatus
  last_device?: 'desktop' | 'mobile' | null
}

interface FriendLinkRow {
  user_a: string
  user_b: string
  profile_a: ProfileProjection | ProfileProjection[] | null
  profile_b: ProfileProjection | ProfileProjection[] | null
}

interface FriendRequestRow {
  id: string
  requester_id: string
  status: RequestView['status']
  created_at: string
  requester: ProfileProjection | ProfileProjection[] | null
}

/**
 * PostgREST gömülü ilişkiyi nesne ya da tek elemanlı dizi döndürebilir.
 * İlk kaydı any'siz daraltır; yoksa null.
 */
function firstOf<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function toFriendView(profile: ProfileProjection | null): FriendView | null {
  if (!profile) return null
  return {
    id: profile.id,
    display_name: profile.display_name,
    username: profile.username,
    avatar_url: profile.avatar_url,
    banner_url: profile.banner_url ?? null,
    bio: profile.bio ?? null,
    created_at: profile.created_at,
    status: profile.status,
    last_device: profile.last_device ?? null,
  }
}

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Bu işlem için Supabase bağlantısı gerekli.')
}

/** profiles.status (manuel) yerine canlı oturumlara göre hesaplanan durumu yazar. */
async function withEffectivePresence(friends: FriendView[]): Promise<FriendView[]> {
  if (friends.length === 0) return friends
  try {
    const presence = await loadEffectivePresence(friends.map((friend) => friend.id))
    return friends.map((friend) => {
      const effective = presence.get(friend.id)
      // Fail-closed: canlı oturumu bilinmeyen kullanıcı bayat durumla çevrimiçi görünmez.
      return effective
        ? {
            ...friend,
            status: effective.status,
            last_device: effective.last_device ?? friend.last_device,
          }
        : { ...friend, status: 'invisible' as const }
    })
  } catch {
    return friends.map((friend) => ({ ...friend, status: 'invisible' as const }))
  }
}

/** Arkadaşlık isteklerindeki üye rozetini de canlı presence ile hesaplar. */
async function withRequestPresence(requests: RequestView[]): Promise<RequestView[]> {
  if (requests.length === 0) return requests
  try {
    const presence = await loadEffectivePresence(requests.map((request) => request.user_id))
    return requests.map((request) => ({
      ...request,
      memberStatus: presence.get(request.user_id)?.status ?? 'invisible',
    }))
  } catch {
    return requests.map((request) => ({ ...request, memberStatus: 'invisible' as const }))
  }
}

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a]
}

const PROFILE_FIELDS =
  'id, display_name, username, avatar_url, banner_url, bio, created_at, status, last_device'

/**
 * Bağlantı profilleri gömülü select ile tek istekte gelir; RLS zaten yalnızca
 * oturum açmış kullanıcının kendi çiftlerini döndürür. İki profil FK'sı
 * belirsiz olduğu için ilişki adı açıkça yazılır.
 */
export async function loadFriends(userId: string): Promise<FriendView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('friendships')
    .select(
      `user_a, user_b,
       profile_a:profiles!friendships_user_a_fkey(${PROFILE_FIELDS}),
       profile_b:profiles!friendships_user_b_fkey(${PROFILE_FIELDS})`,
    )
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error

  const rows = (data ?? []) as FriendLinkRow[]
  const friends = rows.flatMap((link) => {
    const profile = firstOf(link.user_a === userId ? link.profile_b : link.profile_a)
    const friend = toFriendView(profile)
    return friend ? [friend] : []
  })
  return withEffectivePresence(friends)
}

/** İstek sahibi profili de aynı istekte gelir; DM paneli için gereken alanlarla sınırlı. */
export async function loadRequests(userId: string): Promise<RequestView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('friend_requests')
    .select(
      `id, requester_id, status, created_at,
       requester:profiles!friend_requests_requester_id_fkey(id, display_name, username, avatar_url, status)`,
    )
    .eq('addressee_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error

  const rows = (data ?? []) as FriendRequestRow[]
  const requests = rows.map((row) => {
    const requester = firstOf(row.requester)
    return {
      id: row.id,
      user_id: row.requester_id,
      display_name: requester?.display_name ?? translateCurrent('common.member'),
      username: requester?.username ?? 'uye',
      avatar_url: requester?.avatar_url ?? null,
      memberStatus: requester?.status ?? 'online',
      status: row.status,
      created_at: row.created_at,
    }
  })
  return withRequestPresence(requests)
}

/** Kullanıcının gönderdiği bekleyen arkadaşlık isteklerini yükler. */
export async function loadOutgoingRequests(userId: string): Promise<RequestView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('friend_requests')
    .select(
      `id, addressee_id, status, created_at,
       addressee:profiles!friend_requests_addressee_id_fkey(id, display_name, username, avatar_url, status)`,
    )
    .eq('requester_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error

  type OutgoingRow = {
    id: string
    addressee_id: string
    status: RequestView['status']
    created_at: string
    addressee: ProfileProjection | ProfileProjection[] | null
  }

  const requests = ((data ?? []) as OutgoingRow[]).map((row) => {
    const addressee = firstOf(row.addressee)
    return {
      id: row.id,
      user_id: row.addressee_id,
      display_name: addressee?.display_name ?? translateCurrent('common.member'),
      username: addressee?.username ?? 'uye',
      avatar_url: addressee?.avatar_url ?? null,
      memberStatus: addressee?.status ?? 'online',
      status: row.status,
      created_at: row.created_at,
    }
  })
  return withRequestPresence(requests)
}

export async function cancelFriendRequest(requestId: string, userId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('friend_requests')
    .delete()
    .eq('id', requestId)
    .eq('requester_id', userId)
  if (error) throw error
}

export async function hasPendingOutgoingRequest(fromId: string, toId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  const { data, error } = await supabase
    .from('friend_requests')
    .select('id')
    .eq('requester_id', fromId)
    .eq('addressee_id', toId)
    .eq('status', 'pending')
    .maybeSingle()
  if (error) return false
  return Boolean(data?.id)
}

/**
 * Kullanıcının mevcut tüm DM kanallarındaki karşı kişileri döner.
 * Arkadaş kaldırılsa bile dm_channels kaydı durduğu için sohbet geçmişi korunur.
 */
export async function loadDmConversations(userId: string): Promise<FriendView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('dm_channels')
    .select(
      `user_a, user_b,
       profile_a:profiles!dm_channels_user_a_fkey(${PROFILE_FIELDS}),
       profile_b:profiles!dm_channels_user_b_fkey(${PROFILE_FIELDS})`,
    )
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error

  const rows = (data ?? []) as FriendLinkRow[]
  const peers = rows.flatMap((link) => {
    const profile = firstOf(link.user_a === userId ? link.profile_b : link.profile_a)
    const peer = toFriendView(profile)
    return peer ? [peer] : []
  })
  return withEffectivePresence(peers)
}

/** DM sohbetini ve içindeki mesajları kalıcı olarak siler. */
export async function deleteDmConversation(dmChannelId: string): Promise<void> {
  requireConfigured()
  const { error: msgError } = await supabase
    .from('dm_messages')
    .delete()
    .eq('dm_channel_id', dmChannelId)
  if (msgError) throw msgError

  const { error: chError } = await supabase.from('dm_channels').delete().eq('id', dmChannelId)
  if (chError) throw chError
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
  const { data: updated, error: updateError } = await supabase
    .from('friend_requests')
    .update({ status: accept ? 'accepted' : 'rejected' })
    .eq('id', requestId)
    .eq('requester_id', otherId)
    .eq('addressee_id', fromId)
    .select('id')
  if (updateError) throw updateError
  if (!updated?.length) throw new Error('Bu istek bulunamadı veya zaten yanıtlandı.')
  if (!accept) return

  const [userA, userB] = orderedPair(fromId, otherId)
  // Sıralı yazım bilinçli: şemada atomik bir rpc yok, mevcut RLS yalnızca INSERT
  // politikası veriyor. ignoreDuplicates ile ON CONFLICT DO NOTHING kullanılır;
  // böylece tekrar kabulde UPDATE yetkisi aranmaz ve yazımlar idempotent kalır.
  // Bir adım başarısız olursa istek 'accepted' kalabilir; arayüz refresh() ile
  // tekrar denediğinde bu iki upsert güvenle tamamlanır.
  const { error: friendError } = await supabase
    .from('friendships')
    .upsert(
      { user_a: userA, user_b: userB },
      { onConflict: 'user_a,user_b', ignoreDuplicates: true },
    )
  if (friendError) throw friendError

  // Kanal oluşturma ensure_dm_channel RPC'sinden: arkadaşlık kontrolü
  // sunucuda yapılır, yarışa karşı güvenlidir (bkz. ensureDmChannel).
  const { error: dmError } = await supabase.rpc('ensure_dm_channel', {
    p_other_id: otherId,
  })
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

/**
 * Var olan DM kanalını döner ya da oluşturur. Arkadaşlık kontrolü ve kanal
 * oluşturma sunucudaki ensure_dm_channel RPC'sinde yapılır; ham INSERT
 * politikası (42501) hatasına kullanıcı artık maruz kalmaz. Arkadaş
 * olmayan çift için anlaşılır bir hata fırlatılır.
 */
export async function ensureDmChannel(fromId: string, otherId: string): Promise<string> {
  requireConfigured()
  void fromId
  const { data, error } = await supabase.rpc('ensure_dm_channel', { p_other_id: otherId })
  if (error) {
    if (error.message.includes('not_friends')) {
      throw new Error(translateCurrent('dm.notFriends'))
    }
    if (error.message.includes('invalid_other_user')) {
      throw new Error(translateCurrent('dm.invalidDmUser'))
    }
    throw error
  }
  if (typeof data !== 'string' || !data) throw new Error(translateCurrent('dm.errorOpen'))
  return data
}

/** DB satırının ham hâli: legacy satırda content, şifrelide enc_envelope dolu. */
interface DmMessageRow {
  id: string
  dm_channel_id: string
  author_id: string
  content: string | null
  enc_envelope: string | null
  created_at: string
  edited_at: string | null
}

// getUser() ağ isteği yapar; ilk çağrıda çözülüp oturum boyunca cache'lenir.
let currentUserIdPromise: Promise<string | null> | null = null

if (isSupabaseConfigured) {
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') currentUserIdPromise = null
  })
}

function currentUserId(): Promise<string | null> {
  if (!currentUserIdPromise) {
    currentUserIdPromise = supabase.auth
      .getUser()
      .then(({ data }) => data.user?.id ?? null)
      .catch(() => null)
  }
  return currentUserIdPromise
}

/** Cihaz anahtarını garanti eder; başarısız olursa mesaj akışı yine de sürer. */
async function ensureCurrentDeviceKey(userId?: string): Promise<void> {
  try {
    const uid = userId ?? (await currentUserId())
    if (uid) await ensureMyDeviceKey(uid)
  } catch {
    // Legacy satırlar ve düz metin gönderim bu olmadan da çalışır.
  }
}

async function decryptDmRow(row: DmMessageRow): Promise<DmMessage> {
  const base = {
    id: row.id,
    dm_channel_id: row.dm_channel_id,
    author_id: row.author_id,
    created_at: row.created_at,
    edited_at: row.edited_at,
    enc_envelope: null,
  }
  if (row.content != null) return { ...base, content: row.content }
  if (row.enc_envelope) {
    try {
      return { ...base, content: await decryptDmEnvelope(row.enc_envelope) }
    } catch {
      return { ...base, content: '', undecryptable: true }
    }
  }
  return { ...base, content: '', undecryptable: true }
}

function decryptDmRows(rows: DmMessageRow[]): Promise<DmMessage[]> {
  return Promise.all(rows.map(decryptDmRow))
}

export async function loadDmMessages(dmId: string): Promise<DmMessage[]> {
  requireConfigured()
  await ensureCurrentDeviceKey()
  const { data, error } = await supabase
    .from('dm_messages')
    .select('id, dm_channel_id, author_id, content, enc_envelope, created_at, edited_at')
    .eq('dm_channel_id', dmId)
    .order('created_at', { ascending: true })
    .limit(200)
  if (error) throw error
  return decryptDmRows((data ?? []) as DmMessageRow[])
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
  await ensureCurrentDeviceKey(authorId)
  const sealed = await encryptDmText(await memberUserIdsForChannel(dmId), clean)
  const { data, error } = await supabase
    .from('dm_messages')
    .insert({
      dm_channel_id: dmId,
      author_id: authorId,
      content: sealed.content,
      enc_envelope: sealed.enc_envelope,
    })
    .select('id, dm_channel_id, author_id, content, enc_envelope, created_at, edited_at')
    .single()
  if (error) throw error
  return decryptDmRow(data as DmMessageRow)
}

export interface DmSubscriptionHandlers {
  onInsert: (message: DmMessage) => void
  onUpdate?: (message: DmMessage) => void
  onDelete?: (messageId: string) => void
}

export async function updateDmMessage(
  messageId: string,
  authorId: string,
  content: string,
): Promise<DmMessage> {
  requireConfigured()
  const clean = content.trim()
  if (!clean) throw new Error('Mesaj boş olamaz.')
  if (clean.length > 4000) throw new Error('Mesaj en fazla 4000 karakter olabilir.')
  await ensureCurrentDeviceKey(authorId)
  const { data: existing } = await supabase
    .from('dm_messages')
    .select('dm_channel_id')
    .eq('id', messageId)
    .eq('author_id', authorId)
    .maybeSingle()
  const channelId = (existing as { dm_channel_id: string } | null)?.dm_channel_id
  const memberIds = channelId ? await memberUserIdsForChannel(channelId) : [authorId]
  const sealed = await encryptDmText(memberIds, clean)
  const { data, error } = await supabase
    .from('dm_messages')
    .update({
      content: sealed.content,
      enc_envelope: sealed.enc_envelope,
      edited_at: new Date().toISOString(),
    })
    .eq('id', messageId)
    .eq('author_id', authorId)
    .select('id, dm_channel_id, author_id, content, enc_envelope, created_at, edited_at')
    .single()
  if (error) throw error
  return decryptDmRow(data as DmMessageRow)
}

export async function deleteDmMessage(messageId: string, authorId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('dm_messages')
    .delete()
    .eq('id', messageId)
    .eq('author_id', authorId)
  if (error) throw error
}

/**
 * INSERT, UPDATE ve DELETE olaylarını abone eder ve senkron bir `() => void` temizleyici döndürür.
 */
export function subscribeDmMessages(
  dmId: string,
  handlers: DmSubscriptionHandlers,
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
      (payload) => {
        void decryptDmRow(payload.new as DmMessageRow).then(handlers.onInsert)
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'dm_messages',
        filter: `dm_channel_id=eq.${dmId}`,
      },
      (payload) => {
        void decryptDmRow(payload.new as DmMessageRow).then((message) =>
          handlers.onUpdate?.(message),
        )
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'dm_messages',
        filter: `dm_channel_id=eq.${dmId}`,
      },
      (payload) => {
        const oldRow = payload.old as { id?: string } | null
        if (oldRow?.id) handlers.onDelete?.(oldRow.id)
      },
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

export interface InviteOptions {
  channelId?: string | null
  /** ISO tarih; null/undefined = süresiz. */
  expiresAt?: string | null
  /** null/undefined = sınırsız. */
  maxUses?: number | null
  isTemporary?: boolean
}

export async function createInvite(
  serverId: string,
  userId: string,
  options?: InviteOptions,
): Promise<string> {
  requireConfigured()
  const code = makeInviteCode()
  const { error } = await supabase.from('server_invites').insert({
    code,
    server_id: serverId,
    created_by: userId,
    ...(options?.channelId ? { channel_id: options.channelId } : {}),
    ...(options?.expiresAt ? { expires_at: options.expiresAt } : {}),
    ...(options?.maxUses ? { max_uses: options.maxUses } : {}),
    ...(options?.isTemporary ? { is_temporary: true } : {}),
  })
  if (error) throw error
  return code
}

/** Kullanıcının bu sunucudaki eski davet bağlantılarını geçersiz kılar. */
export async function deleteMyInvites(serverId: string, userId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_invites')
    .delete()
    .eq('server_id', serverId)
    .eq('created_by', userId)
  if (error) throw error
}

export interface MyInvite {
  code: string
  channel_id: string | null
  expires_at: string | null
  max_uses: number | null
  is_temporary: boolean
}

/** Davet modalı açıkken kullanıcının geçerli en güncel bağlantısını döndürür (tablo listeleme kapalı). */
export async function loadMyLatestInvite(serverId: string): Promise<MyInvite | null> {
  requireConfigured()
  const { data, error } = await supabase.rpc('get_my_latest_invite', { p_server: serverId })
  if (error) throw error
  return ((data ?? []) as MyInvite[])[0] ?? null
}

export interface RedeemedInvite {
  server_id: string
  channel_id: string | null
  temporary_until: string | null
}

/** Katılım öncesi geçerliliği doğrular, sayacı artırır; geçersizse null döner. */
export async function redeemInvite(code: string): Promise<RedeemedInvite | null> {
  requireConfigured()
  const { data, error } = await supabase.rpc('redeem_invite', { p_code: code.trim() })
  if (error) throw error
  return ((data ?? []) as RedeemedInvite[])[0] ?? null
}

export interface InvitePreview {
  code: string
  server_id: string
  server_name: string
  icon_url: string | null
  banner_url: string | null
  created_at: string
  member_count: number
  online_count: number
  is_member: boolean
  channel_id: string | null
}

const invitePreviewCache = new Map<string, { at: number; data: InvitePreview | null }>()
const INVITE_PREVIEW_TTL = 60_000

export function invalidateInvitePreview(code?: string) {
  if (code) invitePreviewCache.delete(code)
  else invitePreviewCache.clear()
}

/**
 * Davet kodunun güvenli önizlemesini RPC üzerinden okur (tablo listeleme kapalı).
 * Aynı kod için TTL süresince in-memory cache kullanılır.
 */
export async function getInvitePreview(
  code: string,
  force = false,
): Promise<InvitePreview | null> {
  requireConfigured()
  const clean = code.trim()
  if (!clean) return null
  const cached = invitePreviewCache.get(clean)
  if (!force && cached && Date.now() - cached.at < INVITE_PREVIEW_TTL) return cached.data

  const { data, error } = await supabase.rpc('get_invite_preview', { p_code: clean })
  if (error) throw error
  const rows = (data ?? []) as InvitePreview[]
  const preview = rows[0] ?? null
  invitePreviewCache.set(clean, { at: Date.now(), data: preview })
  return preview
}

export async function getInviteServer(code: string): Promise<string | null> {
  const preview = await getInvitePreview(code)
  return preview?.server_id ?? null
}

export interface DiscoverServer {
  id: string
  name: string
  description: string | null
  icon_url: string | null
  banner_url: string | null
  created_at: string
  member_count: number
  online_count: number
  is_member: boolean
}

/** Keşfet sayfası: yalnızca keşfete açık sunucular, tek RPC sorgusuyla. */
export async function getDiscoverServers(): Promise<DiscoverServer[]> {
  requireConfigured()
  const { data, error } = await supabase.rpc('get_discover_servers')
  if (error) throw error
  return (data ?? []) as DiscoverServer[]
}

export async function leaveServer(serverId: string, userId: string): Promise<void> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_members')
    .delete()
    .eq('server_id', serverId)
    .eq('user_id', userId)
    .select('server_id')
  if (error) throw error
  if (!data || data.length === 0) {
    throw new Error('Üyelik bulunamadı veya ayrılma yetkin yok.')
  }
  invalidateInvitePreview()
}

export async function joinServer(
  serverId: string,
  userId: string,
  temporaryUntil?: string | null,
): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_members')
    .upsert(
      {
        server_id: serverId,
        user_id: userId,
        role: 'member',
        ...(temporaryUntil !== undefined ? { temporary_until: temporaryUntil } : {}),
      },
      { onConflict: 'server_id,user_id' },
    )
  if (error) throw error
}
