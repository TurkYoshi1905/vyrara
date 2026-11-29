import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type {
  Channel,
  ChannelCategory,
  Server,
  Workspace,
  WorkspaceMember,
} from '@/types/workspace'

function emptyWorkspace(): Workspace {
  return { servers: [], channels: [], members: [], categories: [], myRoles: {} }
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

  const [serverResult, channelResult, memberResult, roleResult, categoryResult] = await Promise.all(
    [
      supabase
        .from('servers')
        .select('id, name, description, icon_url, owner_id')
        .order('name', { ascending: true }),
      supabase
        .from('channels')
        .select('id, server_id, category_id, name, topic, kind, position')
        .order('position', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, display_name, username, avatar_url, status')
        .order('display_name', { ascending: true })
        .limit(60),
      supabase.from('server_members').select('server_id, role').eq('user_id', userId),
      supabase
        .from('channel_categories')
        .select('id, server_id, name, position')
        .order('position', { ascending: true }),
    ],
  )

  if (
    serverResult.error ||
    channelResult.error ||
    memberResult.error ||
    roleResult.error ||
    categoryResult.error
  ) {
    console.error('[Vyrara] Çalışma alanı okunamadı:', {
      servers: serverResult.error?.message,
      channels: channelResult.error?.message,
      members: memberResult.error?.message,
      roles: roleResult.error?.message,
      categories: categoryResult.error?.message,
    })
    return emptyWorkspace()
  }

  const data: Workspace = {
    servers: (serverResult.data ?? []) as Server[],
    channels: (channelResult.data ?? []) as Channel[],
    members: (memberResult.data ?? []) as WorkspaceMember[],
    categories: (categoryResult.data ?? []) as ChannelCategory[],
    myRoles: Object.fromEntries(
      (
        (roleResult.data ?? []) as Array<{ server_id: string; role: 'owner' | 'admin' | 'member' }>
      ).map((row) => [row.server_id, row.role]),
    ),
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
      topic: 'Herkes burada başlar.',
      kind: 'text',
      position: 0,
    },
    { server_id: created.id, name: 'genel-ses', topic: 'Sohbet odası', kind: 'voice', position: 1 },
  ])
  if (channelError) console.error('[Vyrara] Varsayılan kanallar eklenemedi:', channelError.message)

  invalidateWorkspace(ownerId)
  return { workspace: await loadWorkspace(ownerId, true), serverId: created.id }
}
