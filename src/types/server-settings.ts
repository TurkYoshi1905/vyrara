import type { MemberStatus } from '@/types/workspace'

export type ServerRole = 'owner' | 'admin' | 'member'

export type RolePermission =
  | 'administrator'
  | 'manage_server'
  | 'manage_channels'
  | 'manage_roles'
  | 'manage_expressions'
  | 'view_audit_log'
  | 'create_invites'
  | 'kick_members'
  | 'send_messages'
  | 'manage_messages'
  | 'mention_everyone'
  | 'attach_links'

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

export type AuditLogCategory = 'server' | 'channel' | 'role' | 'member' | 'emoji'

export interface ServerAuditLogEntry {
  id: string
  server_id: string
  actor_id: string | null
  actor_name: string
  actor_username: string | null
  actor_avatar: string | null
  action: string
  category: AuditLogCategory
  target_label: string
  details: Record<string, unknown>
  created_at: string
}
