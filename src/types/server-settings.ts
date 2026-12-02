import type { MemberStatus } from '@/types/workspace'

export type ServerRole = 'owner' | 'admin' | 'member'

export type RolePermission =
  | 'manage_channels'
  | 'manage_roles'
  | 'manage_messages'
  | 'kick_members'

export interface CustomRole {
  id: string
  server_id: string
  name: string
  color: string
  permissions: RolePermission[]
  position: number
}

export interface ServerMemberRole {
  server_id: string
  user_id: string
  role_id: string
}

export interface ServerMemberView {
  user_id: string
  role: ServerRole
  display_name: string
  username: string
  avatar_url: string | null
  status: MemberStatus
}

export interface ChannelDraft {
  name: string
  topic: string | null
  kind: 'text' | 'voice'
}
