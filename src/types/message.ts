export interface ChatMessage {
  id: string
  channel_id: string
  author_id: string
  content: string
  created_at: string
  edited_at: string | null
}
