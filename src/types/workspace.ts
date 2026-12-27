import type { CustomRole, ServerMemberRole } from '@/types/server-settings'

export type ChannelKind = 'text' | 'voice'
export type MemberStatus = 'online' | 'idle' | 'dnd' | 'invisible'

export interface Server {
  id: string
  name: string
  description: string | null
  icon_url: string | null
  banner_url?: string | null
  owner_id: string
  discover_enabled?: boolean
}

export interface ChannelCategory {
  id: string
  server_id: string
  name: string
  position: number
}

export interface Channel {
  id: string
  server_id: string
  category_id: string | null
  name: string
  topic: string | null
  kind: ChannelKind
  position: number
}

export interface WorkspaceMember {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  banner_url?: string | null
  bio?: string | null
  created_at?: string
  status: MemberStatus
  last_device?: 'desktop' | 'mobile' | null
  last_seen_at?: string | null
}

export interface Workspace {
  servers: Server[]
  channels: Channel[]
  members: WorkspaceMember[]
  /** server_id -> o sunucunun üye kullanıcı id'leri (aktif sunucu listesi buradan türetilir). */
  serverMemberIds: Record<string, string[]>
  /** `${serverId}:${userId}` -> sunucuya katılım tarihi (joined_at). */
  memberJoinedAt: Record<string, string>
  categories: ChannelCategory[]
  roles: CustomRole[]
  memberRoles: ServerMemberRole[]
  /** Kullanıcının sunuculardaki rolleri: server_id -> role */
  myRoles: Record<string, 'owner' | 'admin' | 'member'>
}
