export type UserStatus = 'online' | 'idle' | 'dnd' | 'invisible'

/** Supabase `profiles` tablosunun istemci tarafındaki karşılığı. */
export interface Profile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  banner_url: string | null
  bio: string | null
  status: UserStatus
  tester_approved: boolean
  rules_accepted_at: string | null
  rules_version: string | null
  created_at: string
}
