import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { ChannelDraft, ServerMemberView } from '@/types/server-settings'
import type { Channel, ChannelCategory, Server } from '@/types/workspace'

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Sunucu ayarları için Supabase bağlantısı gerekli.')
}

/** Sunucu üyelerini rollerle birlikte okur. */
export async function loadServerMembers(serverId: string): Promise<ServerMemberView[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_members')
    .select('user_id, role, profiles(display_name, username, avatar_url, status)')
    .eq('server_id', serverId)

  if (error) throw error
  return (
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
    display_name: row.profiles?.display_name ?? 'Üye',
    username: row.profiles?.username ?? 'uye',
    avatar_url: row.profiles?.avatar_url ?? null,
    status: row.profiles?.status ?? 'online',
  }))
}

export async function updateServer(
  serverId: string,
  patch: Pick<Server, 'name' | 'description' | 'icon_url'>,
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
  const { error } = await supabase.from('channels').insert({
    server_id: serverId,
    category_id: categoryId,
    name,
    topic: draft.topic?.trim() || null,
    kind: draft.kind,
    position: 99,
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
  const { error } = await supabase.from('channel_categories').insert({
    server_id: serverId,
    name: clean,
    position: 99,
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
  patch: Partial<Pick<Channel, 'name' | 'topic' | 'position'>>,
): Promise<void> {
  requireConfigured()
  const { error } = await supabase.from('channels').update(patch).eq('id', channelId)
  if (error) throw error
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
