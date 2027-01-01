import { loadEffectivePresence } from '@/lib/presence'
import { translateCurrent } from '@/lib/preferences'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type {
  AuditLogCategory,
  ChannelDraft,
  CustomRole,
  RolePermission,
  ServerAuditLogEntry,
  ServerMemberRole,
  ServerMemberView,
} from '@/types/server-settings'
import type { Channel, ChannelCategory, Server } from '@/types/workspace'

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Sunucu ayarları için Supabase bağlantısı gerekli.')
}

/**
 * SQL'deki `has_server_permission` fonksiyonunun istemci aynası.
 * Otorite her zaman RLS'tir; bu yalnızca arayüz kapılarını çizer.
 * Sıra: sunucu sahibi -> base owner/admin -> özel rolde administrator -> özel rolde yetki.
 */
export function hasServerPermission(
  args: {
    server: Pick<Server, 'id' | 'owner_id'> | null | undefined
    userId: string | null | undefined
    baseRole: ServerMemberView['role'] | undefined
    customPermissions: RolePermission[]
  },
  permission: RolePermission,
): boolean {
  const { server, userId, baseRole, customPermissions } = args
  if (!server || !userId) return false
  if (server.owner_id === userId) return true
  if (baseRole === 'owner' || baseRole === 'admin') return true
  if (customPermissions.includes('administrator')) return true
  return customPermissions.includes(permission)
}

/** Kullanıcının bir sunucudaki özel rollerinin yetkilerini düzleştirir. */
export function collectUserPermissions(
  roles: CustomRole[],
  memberRoles: ServerMemberRole[],
  serverId: string,
  userId: string,
): RolePermission[] {
  const myRoleIds = new Set(
    memberRoles
      .filter((row) => row.server_id === serverId && row.user_id === userId)
      .map((row) => row.role_id),
  )
  return roles
    .filter((role) => role.server_id === serverId && myRoleIds.has(role.id))
    .flatMap((role) => role.permissions)
}

/** Sunucu üyelerini rollerle birlikte okur. */
export async function loadServerMembers(serverId: string): Promise<ServerMemberView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_members')
    .select('user_id, role, profiles(display_name, username, avatar_url, status)')
    .eq('server_id', serverId)

  if (error) throw error
  const members = (
    (data ?? []) as unknown as Array<{
      user_id: string
      role: ServerMemberView['role']
      profiles: {
        display_name: string
        username: string
        avatar_url: string | null
        status: ServerMemberView['status']
      } | null
    }>
  ).map((row) => ({
    user_id: row.user_id,
    role: row.role,
    display_name: row.profiles?.display_name ?? translateCurrent('common.member'),
    username: row.profiles?.username ?? 'uye',
    avatar_url: row.profiles?.avatar_url ?? null,
    status: row.profiles?.status ?? 'online',
  }))
  // Rozetler bayat profiles.status'tan değil canlı oturumlardan hesaplanır (fail-closed).
  try {
    const presence = await loadEffectivePresence(members.map((member) => member.user_id))
    return members.map((member) => ({
      ...member,
      status: presence.get(member.user_id)?.status ?? 'invisible',
    }))
  } catch {
    return members.map((member) => ({ ...member, status: 'invisible' as const }))
  }
}

export async function updateServer(
  serverId: string,
  patch: Partial<Pick<Server, 'name' | 'description' | 'icon_url'>> & {
    discover_enabled?: boolean
  },
): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('servers').update(patch).eq('id', serverId)
  if (error) throw error
}

export async function createChannel(
  serverId: string,
  draft: ChannelDraft,
  categoryId: string | null = null,
): Promise<void> {
  requireConfigured()
  const name = draft.name.trim().toLowerCase().replace(/\s+/g, '-')
  if (!/^[a-z0-9_-]{2,40}$/.test(name)) {
    throw new Error('Kanal adı 2-40 karakter; küçük harf, sayı, - ve _ kullanabilirsin.')
  }
  let channelQuery = supabase
    .from('channels')
    .select('position')
    .eq('server_id', serverId)
    .order('position', { ascending: false })
    .limit(1)
  channelQuery = categoryId
    ? channelQuery.eq('category_id', categoryId)
    : channelQuery.is('category_id', null)
  const { data: lastChannel } = await channelQuery.maybeSingle()
  const nextPosition = (lastChannel?.position ?? -1) + 1
  const { error } = await supabase.from('channels').insert({
    server_id: serverId,
    category_id: categoryId,
    name,
    topic: draft.topic?.trim() || null,
    kind: draft.kind,
    position: nextPosition,
  })
  if (error) throw error
}

export async function loadCategories(serverId: string): Promise<ChannelCategory[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('channel_categories')
    .select('id, server_id, name, position')
    .eq('server_id', serverId)
    .order('position', { ascending: true })
  if (error) throw error
  return (data ?? []) as ChannelCategory[]
}

export async function createCategory(serverId: string, name: string): Promise<void> {
  requireConfigured()
  const clean = name.trim()
  if (clean.length < 2 || clean.length > 40) {
    throw new Error('Kategori adı 2-40 karakter olmalı.')
  }
  const { data: lastCategory } = await supabase
    .from('channel_categories')
    .select('position')
    .eq('server_id', serverId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle()
  const { error } = await supabase.from('channel_categories').insert({
    server_id: serverId,
    name: clean,
    position: (lastCategory?.position ?? -1) + 1,
  })
  if (error) throw error
}

export async function updateCategory(categoryId: string, name: string): Promise<void> {
  requireConfigured()
  const clean = name.trim()
  if (clean.length < 2 || clean.length > 40) {
    throw new Error('Kategori adı 2-40 karakter olmalı.')
  }
  const { error } = await supabase
    .from('channel_categories')
    .update({ name: clean })
    .eq('id', categoryId)
  if (error) throw error
}

export async function deleteCategory(categoryId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('channel_categories').delete().eq('id', categoryId)
  if (error) throw error
}

export async function deleteServer(serverId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('servers').delete().eq('id', serverId)
  if (error) throw error
}

export async function updateChannel(
  channelId: string,
  patch: Partial<Pick<Channel, 'name' | 'topic' | 'position' | 'category_id'>>,
): Promise<void> {
  requireConfigured()
  const payload: Partial<Pick<Channel, 'name' | 'topic' | 'position' | 'category_id'>> = {}
  if (patch.name !== undefined) {
    const cleanName = patch.name.trim().toLowerCase().replace(/\s+/g, '-')
    if (!/^[a-z0-9_-]{2,40}$/.test(cleanName)) {
      throw new Error('Kanal adı 2-40 karakter; küçük harf, sayı, - ve _ kullanabilirsin.')
    }
    payload.name = cleanName
  }
  if (patch.topic !== undefined) {
    payload.topic = patch.topic?.trim() || null
  }
  if (patch.position !== undefined) {
    payload.position = patch.position
  }
  if (patch.category_id !== undefined) {
    payload.category_id = patch.category_id
  }
  const { error } = await supabase
    .from('channels')
    .update(payload)
    .eq('id', channelId)
    .select('id')
    .single()
  if (error) throw error
}

export async function reorderChannels(
  updates: Array<{ id: string; position: number; category_id: string | null }>,
): Promise<void> {
  requireConfigured()
  // v0.2.4: tek transaction'lık atomik RPC (reorder_channels). RPC henüz
  // uygulanmadıysa (PGRST202) eski çoklu update yoluna düşülür.
  const { error } = await supabase.rpc('reorder_channels', { p_updates: updates })
  if (!error) return
  if (error.code !== 'PGRST202' && !error.message.includes('reorder_channels')) throw error
  await Promise.all(
    updates.map(async (item) => {
      const { error: updateError } = await supabase
        .from('channels')
        .update({ position: item.position, category_id: item.category_id })
        .eq('id', item.id)
      if (updateError) throw updateError
    }),
  )
}

export async function deleteChannel(channelId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('channels').delete().eq('id', channelId)
  if (error) throw error
}

export async function updateMemberRole(
  serverId: string,
  userId: string,
  role: ServerMemberView['role'],
): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_members')
    .update({ role })
    .eq('server_id', serverId)
    .eq('user_id', userId)
  if (error) throw error
}

export async function removeMember(serverId: string, userId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_members')
    .delete()
    .eq('server_id', serverId)
    .eq('user_id', userId)
  if (error) throw error
}

export async function loadServerRoles(serverId: string): Promise<CustomRole[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_roles')
    .select('id, server_id, name, color, permissions, position')
    .eq('server_id', serverId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as CustomRole[]
}

export async function createServerRole(
  serverId: string,
  input: { name: string; color: string; permissions: RolePermission[] },
): Promise<CustomRole> {
  requireConfigured()
  const clean = input.name.trim()
  if (clean.length < 1 || clean.length > 32) {
    throw new Error('Rol adı 1-32 karakter olmalı.')
  }
  const color = /^#[0-9A-Fa-f]{6}$/.test(input.color) ? input.color : '#5865F2'
  const { data, error } = await supabase
    .from('server_roles')
    .insert({
      server_id: serverId,
      name: clean,
      color,
      permissions: input.permissions,
    })
    .select('id, server_id, name, color, permissions, position')
    .single()
  if (error) throw error
  return data as CustomRole
}

export async function updateServerRole(
  roleId: string,
  patch: { name: string; color: string; permissions: RolePermission[] },
): Promise<void> {
  requireConfigured()
  const clean = patch.name.trim()
  if (clean.length < 1 || clean.length > 32) {
    throw new Error('Rol adı 1-32 karakter olmalı.')
  }
  const color = /^#[0-9A-Fa-f]{6}$/.test(patch.color) ? patch.color : '#5865F2'
  const { error } = await supabase
    .from('server_roles')
    .update({ name: clean, color, permissions: patch.permissions })
    .eq('id', roleId)
  if (error) throw error
}

export async function deleteServerRole(roleId: string): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('server_roles').delete().eq('id', roleId)
  if (error) throw error
}

export async function loadServerMemberRoles(serverId: string): Promise<ServerMemberRole[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_member_roles')
    .select('server_id, user_id, role_id')
    .eq('server_id', serverId)
  if (error) throw error
  return (data ?? []) as ServerMemberRole[]
}

export async function assignRoleToMember(
  serverId: string,
  userId: string,
  roleId: string,
): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_member_roles')
    .upsert({ server_id: serverId, user_id: userId, role_id: roleId })
  if (error) throw error
}

export async function revokeRoleFromMember(
  serverId: string,
  userId: string,
  roleId: string,
): Promise<void> {
  requireConfigured()
  const { error } = await supabase
    .from('server_member_roles')
    .delete()
    .eq('server_id', serverId)
    .eq('user_id', userId)
    .eq('role_id', roleId)
  if (error) throw error
}

export async function reorderServerRoles(orderedIds: string[]): Promise<void> {
  requireConfigured()
  await Promise.all(
    orderedIds.map(async (id, index) => {
      const { error } = await supabase
        .from('server_roles')
        .update({ position: index })
        .eq('id', id)
      if (error) throw error
    }),
  )
}

export async function recordAuditLog(input: {
  serverId: string
  actorId: string | null | undefined
  action: string
  category: AuditLogCategory
  targetLabel: string
  details?: Record<string, unknown>
}): Promise<void> {
  if (!isSupabaseConfigured || !input.actorId) return
  try {
    await supabase.from('server_audit_logs').insert({
      server_id: input.serverId,
      actor_id: input.actorId,
      action: input.action,
      category: input.category,
      target_label: input.targetLabel,
      details: input.details ?? {},
    })
  } catch {
    // Denetim kaydı yazılamasa bile ana işlem kesintiye uğramaz.
  }
}

export async function loadServerAuditLogs(
  serverId: string,
  limit = 80,
): Promise<ServerAuditLogEntry[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_audit_logs')
    .select(
      'id, server_id, actor_id, action, category, target_label, details, created_at, actor:profiles(display_name, username, avatar_url)',
    )
    .eq('server_id', serverId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  type RawRow = {
    id: string
    server_id: string
    actor_id: string | null
    action: string
    category: AuditLogCategory
    target_label: string
    details: Record<string, unknown> | null
    created_at: string
    actor:
      | { display_name?: string; username?: string; avatar_url?: string | null }
      | Array<{ display_name?: string; username?: string; avatar_url?: string | null }>
      | null
  }

  return ((data ?? []) as RawRow[]).map((row) => {
    const actorObj = Array.isArray(row.actor) ? row.actor[0] : row.actor
    return {
      id: row.id,
      server_id: row.server_id,
      actor_id: row.actor_id,
      actor_name: actorObj?.display_name || translateCurrent('common.unknownMember'),
      actor_username: actorObj?.username || null,
      actor_avatar: actorObj?.avatar_url ?? null,
      action: row.action,
      category: row.category,
      target_label: row.target_label,
      details: row.details ?? {},
      created_at: row.created_at,
    }
  })
}
