import type { UserStatus } from '@/types/profile'

/**
 * Supabase şemasının istemci tarafındaki karşılığı.
 * Kullanım: `createClient<Database>(url, anonKey)` — supabase/schema.sql ile senkron tutulur.
 */
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string
          avatar_url: string | null
          bio: string | null
          banner_url: string | null
          status: UserStatus
          tester_approved: boolean
          created_at: string
        }
        Insert: {
          id: string
          username: string
          display_name: string
          avatar_url?: string | null
          bio?: string | null
          banner_url?: string | null
          status?: UserStatus
          tester_approved?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          avatar_url?: string | null
          bio?: string | null
          banner_url?: string | null
          status?: UserStatus
          created_at?: string
        }
        Relationships: []
      }
      servers: {
        Row: {
          id: string
          name: string
          description: string | null
          icon_url: string | null
          owner_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          icon_url?: string | null
          owner_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          icon_url?: string | null
          owner_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'servers_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      server_members: {
        Row: {
          server_id: string
          user_id: string
          role: 'owner' | 'admin' | 'member'
          joined_at: string
        }
        Insert: {
          server_id: string
          user_id: string
          role?: 'owner' | 'admin' | 'member'
          joined_at?: string
        }
        Update: {
          server_id?: string
          user_id?: string
          role?: 'owner' | 'admin' | 'member'
          joined_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'server_members_server_id_fkey'
            columns: ['server_id']
            isOneToOne: false
            referencedRelation: 'servers'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'server_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      channels: {
        Row: {
          id: string
          server_id: string
          name: string
          topic: string | null
          kind: 'text' | 'voice'
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          server_id: string
          name: string
          topic?: string | null
          kind?: 'text' | 'voice'
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          server_id?: string
          name?: string
          topic?: string | null
          kind?: 'text' | 'voice'
          position?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'channels_server_id_fkey'
            columns: ['server_id']
            isOneToOne: false
            referencedRelation: 'servers'
            referencedColumns: ['id']
          },
        ]
      }
      messages: {
        Row: {
          id: string
          channel_id: string
          author_id: string
          content: string
          created_at: string
          edited_at: string | null
        }
        Insert: {
          id?: string
          channel_id: string
          author_id: string
          content: string
          created_at?: string
          edited_at?: string | null
        }
        Update: {
          id?: string
          channel_id?: string
          author_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'messages_channel_id_fkey'
            columns: ['channel_id']
            isOneToOne: false
            referencedRelation: 'channels'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'messages_author_id_fkey'
            columns: ['author_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      reactions: {
        Row: {
          message_id: string
          user_id: string
          emoji: string
          created_at: string
        }
        Insert: {
          message_id: string
          user_id: string
          emoji: string
          created_at?: string
        }
        Update: {
          message_id?: string
          user_id?: string
          emoji?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reactions_message_id_fkey'
            columns: ['message_id']
            isOneToOne: false
            referencedRelation: 'messages'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reactions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      handle_new_user: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      handle_new_server: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      guard_profile_self_update: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

/** Tablo satır tiplerine kısa yoldan erişim için yardımcılar. */
export type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type MessageRow = Database['public']['Tables']['messages']['Row']
export type ServerRow = Database['public']['Tables']['servers']['Row']
