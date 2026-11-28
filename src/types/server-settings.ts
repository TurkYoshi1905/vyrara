import type { MemberStatus } from '@/types/workspace'

export type ServerRole = 'owner' | 'admin' | 'member'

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
