import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { ChatMessage } from '@/types/message'

const COLUMNS = 'id, channel_id, author_id, content, created_at, edited_at'

/** Kanalın son 200 mesajını okur. Bağlantı yoksa boş döner, sahte mesaj üretmez. */
export async function loadMessages(channelId: string): Promise<ChatMessage[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('messages')
    .select(COLUMNS)
    .eq('channel_id', channelId)
    .order('created_at', { ascending: true })
    .limit(200)

  if (error) {
    console.error('[Vyrara] Mesajlar okunamadı:', error.message)
    return []
  }
  return (data ?? []) as ChatMessage[]
}

export async function sendMessage(
  channelId: string,
  authorId: string,
  content: string,
): Promise<ChatMessage> {
  const clean = content.trim()
  if (!clean) throw new Error('Mesaj boş olamaz.')
  if (clean.length > 4000) throw new Error('Mesaj en fazla 4000 karakter olabilir.')
  if (!isSupabaseConfigured) throw new Error('Mesaj göndermek için Supabase bağlantısı gerekli.')

  const { data, error } = await supabase
    .from('messages')
    .insert({ channel_id: channelId, author_id: authorId, content: clean })
    .select(COLUMNS)
    .single()

  if (error) throw error
  return data as ChatMessage
}

/** Postgres Changes ile yeni mesajları canlı dinler. Abone olmayı bırakan fonksiyonu döndürür. */
export function subscribeToMessages(
  channelId: string,
  onMessage: (message: ChatMessage) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined

  const channel = supabase
    .channel(`vyrara-messages:${channelId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${channelId}`,
      },
      (payload) => {
        onMessage(payload.new as ChatMessage)
      },
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
