import { loadEffectivePresence } from '@/lib/presence'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { FriendView } from '@/lib/social'

export interface GroupDm {
  id: string
  name: string
  ownerId: string
  createdAt: string
  members: FriendView[]
}

export type GroupDmErrorCode =
  | 'group_full'
  | 'already_member'
  | 'not_owner'
  | 'cannot_remove_owner'
  | 'invalid_member_count'
  | 'invalid_name'
  | 'member_not_found'
  | 'not_member'
  | 'not_a_group'
  | 'channel_not_found'
  | 'session_not_usable'
  | 'unknown'

const ERROR_CODES: readonly GroupDmErrorCode[] = [
  'group_full',
  'already_member',
  'not_owner',
  'cannot_remove_owner',
  'invalid_member_count',
  'invalid_name',
  'member_not_found',
  'not_member',
  'not_a_group',
  'channel_not_found',
  'session_not_usable',
]

export class GroupDmError extends Error {
  readonly code: GroupDmErrorCode

  constructor(code: GroupDmErrorCode) {
    super(code)
    this.code = code
  }
}

export function groupDmErrorCode(cause: unknown): GroupDmErrorCode {
  if (cause instanceof GroupDmError) return cause.code
  const message = cause instanceof Error ? cause.message : String(cause ?? '')
  return ERROR_CODES.find((code) => message.includes(code)) ?? 'unknown'
}

interface GroupChannelRow {
  id: string
  name: string | null
  owner_id: string | null
  created_at: string
}

interface MemberRow {
  channel_id: string
  user_id: string
  joined_at: string
}

interface ProfileRow {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  banner_url?: string | null
  bio?: string | null
  created_at?: string
  status: FriendView['status']
  last_device?: 'desktop' | 'mobile' | null
}

const PROFILE_FIELDS =
  'id, display_name, username, avatar_url, banner_url, bio, created_at, status, last_device'

function requireConfigured(): void {
  if (!isSupabaseConfigured) throw new GroupDmError('unknown')
}

function toMemberView(profile: ProfileRow): FriendView {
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

async function withPresence(members: FriendView[]): Promise<FriendView[]> {
  if (members.length === 0) return members
  try {
    const presence = await loadEffectivePresence(members.map((member) => member.id))
    return members.map((member) => {
      const effective = presence.get(member.id)
      return effective
        ? {
            ...member,
            status: effective.status,
            last_device: effective.last_device ?? member.last_device,
          }
        : { ...member, status: 'invisible' as const }
    })
  } catch {
    return members.map((member) => ({ ...member, status: 'invisible' as const }))
  }
}

async function loadMembersFor(channelIds: string[]): Promise<Map<string, FriendView[]>> {
  const grouped = new Map<string, FriendView[]>()
  if (channelIds.length === 0) return grouped
  const { data: memberRows, error: memberError } = await supabase
    .from('dm_group_members')
    .select('channel_id, user_id, joined_at')
    .in('channel_id', channelIds)
    .order('joined_at', { ascending: true })
  if (memberError) throw memberError
  const rows = (memberRows ?? []) as MemberRow[]
  const userIds = [...new Set(rows.map((row) => row.user_id))]
  const profilesById = new Map<string, ProfileRow>()
  if (userIds.length > 0) {
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .in('id', userIds)
    if (profileError) throw profileError
    for (const profile of (profiles ?? []) as ProfileRow[]) profilesById.set(profile.id, profile)
  }
  for (const row of rows) {
    const profile = profilesById.get(row.user_id)
    if (!profile) continue
    const list = grouped.get(row.channel_id) ?? []
    list.push(toMemberView(profile))
    grouped.set(row.channel_id, list)
  }
  for (const [channelId, members] of grouped) grouped.set(channelId, await withPresence(members))
  return grouped
}

function toGroupDm(row: GroupChannelRow, members: FriendView[]): GroupDm {
  return {
    id: row.id,
    name: row.name ?? '',
    ownerId: row.owner_id ?? '',
    createdAt: row.created_at,
    members,
  }
}

/** RLS üyesi olduğum grupları döndürür. */
export async function loadGroupDms(): Promise<GroupDm[]> {
  requireConfigured()
  const { data, error } = await supabase
    .from('dm_channels')
    .select('id, name, owner_id, created_at')
    .eq('kind', 'group')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  const rows = (data ?? []) as GroupChannelRow[]
  const membersByChannel = await loadMembersFor(rows.map((row) => row.id))
  return rows.map((row) => toGroupDm(row, membersByChannel.get(row.id) ?? []))
}

/** Grup artık görünmüyorsa (çıkarılma/silme) null döner. */
export async function loadGroupDm(channelId: string): Promise<GroupDm | null> {
  requireConfigured()
  const { data, error } = await supabase
    .from('dm_channels')
    .select('id, name, owner_id, created_at')
    .eq('id', channelId)
    .eq('kind', 'group')
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const membersByChannel = await loadMembersFor([channelId])
  return toGroupDm(data as GroupChannelRow, membersByChannel.get(channelId) ?? [])
}

async function callRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new GroupDmError(groupDmErrorCode(error))
  return data as T
}

export async function createGroupDm(name: string, memberIds: string[]): Promise<string> {
  requireConfigured()
  const channelId = await callRpc<string>('create_group_dm', {
    p_name: name.trim(),
    p_member_ids: memberIds,
  })
  return channelId
}

export async function addGroupMember(channelId: string, userId: string): Promise<void> {
  requireConfigured()
  await callRpc<null>('add_group_member', { p_channel_id: channelId, p_user_id: userId })
}

export async function removeGroupMember(channelId: string, userId: string): Promise<void> {
  requireConfigured()
  await callRpc<null>('remove_group_member', { p_channel_id: channelId, p_user_id: userId })
}

export async function leaveGroupDm(channelId: string): Promise<void> {
  requireConfigured()
  await callRpc<null>('leave_group_dm', { p_channel_id: channelId })
}

export async function renameGroupDm(channelId: string, name: string): Promise<void> {
  requireConfigured()
  await callRpc<null>('rename_group_dm', { p_channel_id: channelId, p_name: name.trim() })
}

export async function deleteGroupDm(channelId: string): Promise<void> {
  requireConfigured()
  await callRpc<null>('delete_group_dm', { p_channel_id: channelId })
}

/** Kanal/üyelik değişince onChange çağırır; çağıran güncel grubu yeniden yükler. */
export function subscribeGroupDm(channelId: string, onChange: () => void): () => void {
  if (!isSupabaseConfigured) return () => undefined
  const channel = supabase
    .channel(`vyrara-group-dm:${channelId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'dm_group_members',
        filter: `channel_id=eq.${channelId}`,
      },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'dm_channels',
        filter: `id=eq.${channelId}`,
      },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'dm_channels',
        filter: `id=eq.${channelId}`,
      },
      () => onChange(),
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
