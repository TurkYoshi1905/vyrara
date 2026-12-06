export type UserStatus = 'online' | 'idle' | 'dnd' | 'invisible'
export type DeviceKind = 'desktop' | 'mobile'

/** Supabase `profiles` tablosunun istemci tarafındaki karşılığı. */
export interface Profile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  banner_url: string | null
  bio: string | null
  status: UserStatus
  last_device?: DeviceKind | null
  last_seen_at?: string | null
  tester_approved: boolean
  rules_accepted_at: string | null
  rules_version: string | null
  created_at: string
}
