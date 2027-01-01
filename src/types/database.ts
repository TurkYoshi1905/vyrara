import type { UserStatus } from '@/types/profile'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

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
          last_device: 'desktop' | 'mobile' | null
          last_seen_at: string | null
          tester_approved: boolean
          rules_accepted_at: string | null
          rules_version: string | null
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
          last_device?: 'desktop' | 'mobile' | null
          last_seen_at?: string | null
          tester_approved?: boolean
          rules_accepted_at?: string | null
          rules_version?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          avatar_url?: string | null
          bio?: string | null
          banner_url?: string | null
          status?: UserStatus
          last_device?: 'desktop' | 'mobile' | null
          last_seen_at?: string | null
          rules_accepted_at?: string | null
          rules_version?: string | null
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
          banner_url: string | null
          owner_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          icon_url?: string | null
          banner_url?: string | null
          owner_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          icon_url?: string | null
          banner_url?: string | null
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
      channel_categories: {
        Row: {
          id: string
          server_id: string
          name: string
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          server_id: string
          name: string
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          server_id?: string
          name?: string
          position?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'channel_categories_server_id_fkey'
            columns: ['server_id']
            isOneToOne: false
            referencedRelation: 'servers'
            referencedColumns: ['id']
          },
        ]
      }
      channels: {
        Row: {
          id: string
          server_id: string
          category_id: string | null
          name: string
          topic: string | null
          kind: 'text' | 'voice'
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          server_id: string
          category_id?: string | null
          name: string
          topic?: string | null
          kind?: 'text' | 'voice'
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          server_id?: string
          category_id?: string | null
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
          {
            foreignKeyName: 'channels_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'channel_categories'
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
          emoji: string | null
          custom_emoji_id: string | null
          created_at: string
        }
        Insert: {
          message_id: string
          user_id: string
          emoji?: string | null
          custom_emoji_id?: string | null
          created_at?: string
        }
        Update: {
          message_id?: string
          user_id?: string
          emoji?: string | null
          custom_emoji_id?: string | null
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
          {
            foreignKeyName: 'reactions_custom_emoji_id_fkey'
            columns: ['custom_emoji_id']
            isOneToOne: false
            referencedRelation: 'server_emojis'
            referencedColumns: ['id']
          },
        ]
      }
      server_emojis: {
        Row: {
          id: string
          server_id: string
          name: string
          storage_path: string
          image_url: string
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          server_id: string
          name: string
          storage_path: string
          image_url: string
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          server_id?: string
          name?: string
          storage_path?: string
          image_url?: string
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'server_emojis_server_id_fkey'
            columns: ['server_id']
            isOneToOne: false
            referencedRelation: 'servers'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'server_emojis_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      dm_reactions: {
        Row: {
          dm_message_id: string
          user_id: string
          emoji: string
          created_at: string
        }
        Insert: {
          dm_message_id: string
          user_id: string
          emoji: string
          created_at?: string
        }
        Update: {
          dm_message_id?: string
          user_id?: string
          emoji?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dm_reactions_dm_message_id_fkey'
            columns: ['dm_message_id']
            isOneToOne: false
            referencedRelation: 'dm_messages'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'dm_reactions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      friend_requests: {
        Row: {
          id: string
          requester_id: string
          addressee_id: string
          status: 'pending' | 'accepted' | 'rejected'
          created_at: string
        }
        Insert: {
          id?: string
          requester_id: string
          addressee_id: string
          status?: 'pending' | 'accepted' | 'rejected'
          created_at?: string
        }
        Update: {
          id?: string
          requester_id?: string
          addressee_id?: string
          status?: 'pending' | 'accepted' | 'rejected'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'friend_requests_requester_id_fkey'
            columns: ['requester_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'friend_requests_addressee_id_fkey'
            columns: ['addressee_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      friendships: {
        Row: {
          user_a: string
          user_b: string
          created_at: string
        }
        Insert: {
          user_a: string
          user_b: string
          created_at?: string
        }
        Update: {
          user_a?: string
          user_b?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'friendships_user_a_fkey'
            columns: ['user_a']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'friendships_user_b_fkey'
            columns: ['user_b']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      dm_channels: {
        Row: {
          id: string
          user_a: string
          user_b: string
          created_at: string
        }
        Insert: {
          id?: string
          user_a: string
          user_b: string
          created_at?: string
        }
        Update: {
          id?: string
          user_a?: string
          user_b?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dm_channels_user_a_fkey'
            columns: ['user_a']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'dm_channels_user_b_fkey'
            columns: ['user_b']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      dm_messages: {
        Row: {
          id: string
          dm_channel_id: string
          author_id: string
          content: string
          created_at: string
          edited_at: string | null
        }
        Insert: {
          id?: string
          dm_channel_id: string
          author_id: string
          content: string
          created_at?: string
          edited_at?: string | null
        }
        Update: {
          id?: string
          dm_channel_id?: string
          author_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'dm_messages_dm_channel_id_fkey'
            columns: ['dm_channel_id']
            isOneToOne: false
            referencedRelation: 'dm_channels'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'dm_messages_author_id_fkey'
            columns: ['author_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      server_invites: {
        Row: {
          code: string
          server_id: string
          created_by: string
          created_at: string
          uses: number
        }
        Insert: {
          code: string
          server_id: string
          created_by: string
          created_at?: string
          uses?: number
        }
        Update: {
          code?: string
          server_id?: string
          created_by?: string
          created_at?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: 'server_invites_server_id_fkey'
            columns: ['server_id']
            isOneToOne: false
            referencedRelation: 'servers'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'server_invites_created_by_fkey'
            columns: ['created_by']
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
      is_server_member: {
        Args: { p_server_id: string }
        Returns: boolean
      }
      is_channel_member: {
        Args: { p_channel_id: string }
        Returns: boolean
      }
      is_dm_participant: {
        Args: { p_dm_channel_id: string }
        Returns: boolean
      }
      has_server_permission: {
        Args: { p_server_id: string; p_permission: string }
        Returns: boolean
      }
      get_invite_preview: {
        Args: { p_code: string }
        Returns: Array<{
          code: string
          server_id: string
          server_name: string
          icon_url: string | null
          banner_url: string | null
          created_at: string
          member_count: number
          online_count: number
          is_member: boolean
        }>
      }
      public_member_count: {
        Args: Record<string, never>
        Returns: number
      }
      import_server_template: {
        Args: {
          p_name: string
          p_description?: string
          p_categories?: Json
          p_channels?: Json
        }
        Returns: Json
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
