import { loadEffectivePresence } from '@/lib/presence'
import { translateCurrent } from '@/lib/preferences'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { CustomRole, ServerMemberRole } from '@/types/server-settings'
import type {
  Channel,
  ChannelCategory,
  Server,
  Workspace,
  WorkspaceMember,
} from '@/types/workspace'

function emptyWorkspace(): Workspace {
  return {
    servers: [],
    channels: [],
    members: [],
    serverMemberIds: {},
    memberJoinedAt: {},
    categories: [],
    roles: [],
    memberRoles: [],
    myRoles: {},
  }
}

const CACHE_TTL = 30_000
const cache = new Map<string, { at: number; data: Workspace }>()

/** Yazma işlemlerinden sonra çağrılır; bir sonraki okuma zorla Supabase'e gider. */
export function invalidateWorkspace(userId?: string | null) {
  if (userId) cache.delete(userId)
  else cache.clear()
}

/** Sunucuları, kanalları ve üyeleri yalnızca Supabase'den okur. Örnek veri yok. */
export async function loadWorkspace(userId: string | null, force = false): Promise<Workspace> {
  if (!isSupabaseConfigured || !userId) return emptyWorkspace()

  const cached = cache.get(userId)
  if (!force && cached && Date.now() - cached.at < CACHE_TTL) return cached.data

  const [
    serverResult,
    channelResult,
    roleResult,
    categoryResult,
    linkResult,
    customRolesResult,
    memberRolesResult,
  ] = await Promise.all([
    supabase
      .from('servers')
      .select('id, name, description, icon_url, banner_url, owner_id, discover_enabled')
      .order('name', { ascending: true }),
    supabase
      .from('channels')
      .select('id, server_id, category_id, name, topic, kind, position, created_at')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    // Tek doğruluk kaynağı: kullanıcının üyelikleri. RLS mesaj okumayı da
    // kanal üyeliğine bağladığı için üye olunmayan sunucu rayda görünmemeli.
    supabase.from('server_members').select('server_id, role').eq('user_id', userId),
    supabase
      .from('channel_categories')
      .select('id, server_id, name, position, created_at')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    // Üye listesini aynı sunucularla sınırlamak için üyelik eşlemesi (sunucu -> kullanıcı id).
    supabase.from('server_members').select('server_id, user_id, joined_at, position'),
    supabase
      .from('server_roles')
      .select('id, server_id, name, color, permissions, position')
      .order('position', { ascending: true }),
    supabase.from('server_member_roles').select('server_id, user_id, role_id'),
  ])

  if (
    serverResult.error ||
    channelResult.error ||
    roleResult.error ||
    categoryResult.error ||
    linkResult.error
  ) {
    console.error('[Vyrara] Çalışma alanı okunamadı:', {
      servers: serverResult.error?.message,
      channels: channelResult.error?.message,
      roles: roleResult.error?.message,
      categories: categoryResult.error?.message,
      links: linkResult.error?.message,
    })
    return emptyWorkspace()
  }

  const roleRows = (roleResult.data ?? []) as Array<{
    server_id: string
    role: 'owner' | 'admin' | 'member'
  }>
  const myRoles: Workspace['myRoles'] = Object.fromEntries(
    roleRows.map((row) => [row.server_id, row.role]),
  )

  // handle_new_server() sahibi 'owner' üye olarak ekler; tetikleyici kaçarsa
  // owner_id eşleşmesi de aynı kapıyı açar.
  const allowed = new Set<string>(roleRows.map((row) => row.server_id))
  const serverRows = (serverResult.data ?? []) as Server[]
  const servers = serverRows.filter((server) => {
    const joined = allowed.has(server.id) || server.owner_id === userId
    if (joined) allowed.add(server.id)
    return joined
  })
  const channelRows = (channelResult.data ?? []) as Channel[]
  const channels = channelRows.filter((channel) => allowed.has(channel.server_id))
  const categoryRows = (categoryResult.data ?? []) as ChannelCategory[]
  const categories = categoryRows.filter((category) => allowed.has(category.server_id))

  const linkRows = (linkResult.data ?? []) as Array<{
    server_id: string
    user_id: string
    joined_at?: string | null
    position?: number | null
  }>
  // Sunucu sırası: kullanıcının kendi üyelik position'ı; yoksa sona, eşitlikte ada göre.
  const myPositions = new Map(
    linkRows
      .filter((row) => row.user_id === userId)
      .map((row) => [row.server_id, row.position ?? Number.MAX_SAFE_INTEGER]),
  )
  servers.sort((a, b) => {
    const byPosition = (myPositions.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (myPositions.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    return byPosition !== 0 ? byPosition : a.name.localeCompare(b.name, 'tr')
  })
  const allowedLinks = linkRows.filter((row) => allowed.has(row.server_id))
  const memberIds = new Set<string>(allowedLinks.map((row) => row.user_id))
  const serverMemberIds: Record<string, string[]> = {}
  const memberJoinedAt: Record<string, string> = {}
  for (const row of allowedLinks) {
    const list = serverMemberIds[row.server_id] ?? []
    if (!list.includes(row.user_id)) list.push(row.user_id)
    serverMemberIds[row.server_id] = list
    if (row.joined_at) memberJoinedAt[`${row.server_id}:${row.user_id}`] = row.joined_at
  }

  // Profiller yalnızca üye id'lerine göre hedefli sorgulanır (limit(60) kesmesi yok).
  let members: WorkspaceMember[] = []
  if (memberIds.size > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, display_name, username, avatar_url, banner_url, bio, created_at, status, last_device, last_seen_at')
      .in('id', Array.from(memberIds))
      .order('display_name', { ascending: true })
    if (profileError) {
      console.error('[Vyrara] Üye profilleri okunamadı:', profileError.message)
      return emptyWorkspace()
    }
    members = (profileData ?? []) as WorkspaceMember[]
    // Görüntülenen durum canlı oturumlardan hesaplanır; bayat profiles.status
    // çevrimiçi sayılmaz (oturumu olmayan kullanıcı çevrimdışı görünür).
    try {
      const presence = await loadEffectivePresence(members.map((member) => member.id))
      members = members.map((member) => {
        const effective = presence.get(member.id)
        return effective
          ? {
              ...member,
              status: effective.status,
              last_device: effective.last_device ?? member.last_device,
              last_seen_at: effective.last_seen_at ?? member.last_seen_at,
            }
          : { ...member, status: 'invisible' as const }
      })
    } catch (cause) {
      // Fail-closed: presence okunamazsa kimse bayat profiles.status ile çevrimiçi görünmez.
      console.error('[Vyrara] Presence durumu okunamadı:', cause)
      members = members.map((member) => ({ ...member, status: 'invisible' as const }))
    }
  }
  const roles = ((customRolesResult.data ?? []) as CustomRole[]).filter((role) =>
    allowed.has(role.server_id),
  )
  const memberRoles = ((memberRolesResult.data ?? []) as ServerMemberRole[]).filter((row) =>
    allowed.has(row.server_id),
  )

  const data: Workspace = {
    servers,
    channels,
    members,
    serverMemberIds,
    memberJoinedAt,
    categories,
    roles,
    memberRoles,
    myRoles,
  }
  cache.set(userId, { at: Date.now(), data })
  return data
}

/** Yeni sunucu + üç temel kanal oluşturur. Yalnızca gerçek Supabase bağlantısıyla çalışır. */
export async function createServer(
  name: string,
  ownerId: string | null,
): Promise<{ workspace: Workspace; serverId: string }> {
  const clean = name.trim()
  if (clean.length < 2 || clean.length > 80) {
    throw new Error('Sunucu adı 2-80 karakter olmalı.')
  }
  if (!isSupabaseConfigured || !ownerId) {
    throw new Error('Sunucu oluşturmak için Supabase bağlantısı gerekli.')
  }

  const { data, error } = await supabase
    .from('servers')
    .insert({ name: clean, owner_id: ownerId })
    .select('id, name, description, icon_url, owner_id')
    .single()

  if (error) throw error
  const created = data as Server

  const { error: channelError } = await supabase.from('channels').insert([
    {
      server_id: created.id,
      name: 'genel',
      topic: translateCurrent('libErrors.defaultChannelTopic'),
      kind: 'text',
      position: 0,
    },
    { server_id: created.id, name: 'genel-ses', topic: translateCurrent('libErrors.defaultVoiceTopic'), kind: 'voice', position: 1 },
  ])
  if (channelError) console.error('[Vyrara] Varsayılan kanallar eklenemedi:', channelError.message)

  invalidateWorkspace(ownerId)
  return { workspace: await loadWorkspace(ownerId, true), serverId: created.id }
}

export interface ImportServerTemplateResult {
  workspace: Workspace
  serverId: string
  firstChannelId: string | null
}

/** Discord şablonunu tek transaction RPC ile aktarır (atomik). */
export async function importServerTemplate(
  ownerId: string | null,
  payload: {
    name: string
    description: string | null
    categories: Array<{ key: string; name: string; position: number }>
    channels: Array<{
      name: string
      kind: 'text' | 'voice'
      topic: string | null
      category_key: string | null
      position: number
    }>
  },
): Promise<ImportServerTemplateResult> {
  if (!isSupabaseConfigured || !ownerId) {
    throw new Error('Sunucu oluşturmak için Supabase bağlantısı gerekli.')
  }
  const { data, error } = await supabase.rpc('import_server_template', {
    p_name: payload.name,
    p_description: payload.description ?? '',
    p_categories: payload.categories,
    p_channels: payload.channels,
  })
  if (error) throw error
  const result = (data ?? {}) as { server_id?: string; first_text_channel_id?: string | null }
  const serverId = result.server_id ?? ''
  if (!serverId) throw new Error('Sunucu oluşturulamadı.')
  invalidateWorkspace(ownerId)
  return {
    workspace: await loadWorkspace(ownerId, true),
    serverId,
    firstChannelId: result.first_text_channel_id ?? null,
  }
}

/** Kullanıcının üye olduğu sunucu sayısı üst sınırı (DB tetikleyicisi de bunu uygular). */
export const SERVER_MEMBER_LIMIT = 100

/** Katılım öncesi sınır kontrolü için tek sayaç sorgusu. */
export async function getMyServerCount(userId: string): Promise<number> {
  if (!isSupabaseConfigured) return 0
  const { count, error } = await supabase
    .from('server_members')
    .select('server_id', { count: 'exact', head: true })
    .eq('user_id', userId)
  if (error) throw error
  return count ?? 0
}

/** Sunucu sırasını tek transaction'da kaydeder (reorder_servers RPC). */
export async function reorderServers(orderedIds: string[], userId: string): Promise<void> {
  if (!isSupabaseConfigured || orderedIds.length === 0) return
  const { error } = await supabase.rpc('reorder_servers', { p_order: orderedIds })
  if (error) throw error
  invalidateWorkspace(userId)
}
