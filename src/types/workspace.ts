export type ChannelKind = 'text' | 'voice'
export type MemberStatus = 'online' | 'idle' | 'dnd' | 'invisible'

export interface Server {
  id: string
  name: string
  description: string | null
  icon_url: string | null
  owner_id: string
}

export interface Channel {
  id: string
  server_id: string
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
  status: MemberStatus
}

export interface Workspace {
  servers: Server[]
  channels: Channel[]
  members: WorkspaceMember[]
  /** Kullanıcının sunuculardaki rolleri: server_id -> role */
  myRoles: Record<string, 'owner' | 'admin' | 'member'>
}
