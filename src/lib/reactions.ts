import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { RawReaction, ReactionSelection } from '@/types/custom-emoji'

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Tepki işlemleri için Supabase bağlantısı gerekli.')
}

interface ChannelReactionRow {
  message_id: string
  user_id: string
  emoji: string | null
  custom_emoji_id: string | null
}

interface DmReactionRow {
  dm_message_id: string
  user_id: string
  emoji: string
}

export async function loadChannelReactions(messageIds: string[]): Promise<RawReaction[]> {
  if (messageIds.length === 0 || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('reactions')
    .select('message_id, user_id, emoji, custom_emoji_id')
    .in('message_id', messageIds)
  if (error) throw error
  return ((data ?? []) as ChannelReactionRow[]).map((row) => ({
    messageKeyId: row.message_id,
    user_id: row.user_id,
    emoji: row.emoji,
    custom_emoji_id: row.custom_emoji_id,
  }))
}

export async function loadDmReactions(messageIds: string[]): Promise<RawReaction[]> {
  if (messageIds.length === 0 || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('dm_reactions')
    .select('dm_message_id, user_id, emoji')
    .in('dm_message_id', messageIds)
  if (error) throw error
  return ((data ?? []) as DmReactionRow[]).map((row) => ({
    messageKeyId: row.dm_message_id,
    user_id: row.user_id,
    emoji: row.emoji,
    custom_emoji_id: null,
  }))
}

export async function setChannelReaction(
  messageId: string,
  userId: string,
  selection: ReactionSelection,
  active: boolean,
): Promise<void> {
  requireConfigured()
  if (active) {
    const row: {
      message_id: string
      user_id: string
      emoji: string | null
      custom_emoji_id: string | null
    } =
      selection.kind === 'unicode'
        ? { message_id: messageId, user_id: userId, emoji: selection.emoji, custom_emoji_id: null }
        : { message_id: messageId, user_id: userId, emoji: null, custom_emoji_id: selection.customEmojiId }
    const { error } = await supabase.from('reactions').insert(row)
    // Partial unique index çakışması = zaten tepki verilmiş (idempotent)
    if (error && error.code !== '23505') throw error
  } else {
    const query = supabase.from('reactions').delete().eq('message_id', messageId).eq('user_id', userId)
    const scoped =
      selection.kind === 'unicode'
        ? query.eq('emoji', selection.emoji)
        : query.eq('custom_emoji_id', selection.customEmojiId)
    const { error } = await scoped
    if (error) throw error
  }
}

export async function setDmReaction(
  dmMessageId: string,
  userId: string,
  emoji: string,
  active: boolean,
): Promise<void> {
  requireConfigured()
  if (active) {
    const { error } = await supabase
      .from('dm_reactions')
      .insert({ dm_message_id: dmMessageId, user_id: userId, emoji })
    if (error && error.code !== '23505') throw error
  } else {
    const { error } = await supabase
      .from('dm_reactions')
      .delete()
      .eq('dm_message_id', dmMessageId)
      .eq('user_id', userId)
      .eq('emoji', emoji)
    if (error) throw error
  }
}

export interface ReactionChange {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  row: RawReaction | null
}

let channelReactionSubSeq = 0
let dmReactionSubSeq = 0

/** Abonelik durumunu tek yerden önekli loglar; SUBSCRIBED de görünür olur (sessiz hata gizlenmez). */
function logReactionSubscription(
  label: string,
  channelName: string,
  status: string,
  error?: Error,
): void {
  if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
    console.warn(`[Vyrara] ${label} aboneliği:`, channelName, status, error?.message ?? '')
  }
}

const REACTION_RESUBSCRIBE_DELAY_MS = 2000

export function subscribeChannelReactions(
  onChange: (change: ReactionChange) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined
  let disposed = false
  let retried = false
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let channel: ReturnType<typeof supabase.channel> | null = null

  const connect = (): void => {
    const channelName = `vyrara-reactions-${++channelReactionSubSeq}`
    const current = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reactions' },
        (payload) => {
          const row = payload.new as ChannelReactionRow
          if (row?.message_id)
            onChange({
              eventType: 'INSERT',
              row: {
                messageKeyId: row.message_id,
                user_id: row.user_id,
                emoji: row.emoji ?? null,
                custom_emoji_id: row.custom_emoji_id ?? null,
              },
            })
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'reactions' },
        (payload) => {
          const row = payload.old as Partial<ChannelReactionRow>
          if (row?.message_id && row?.user_id)
            onChange({
              eventType: 'DELETE',
              row: {
                messageKeyId: row.message_id,
                user_id: row.user_id,
                emoji: row.emoji ?? null,
                custom_emoji_id: row.custom_emoji_id ?? null,
              },
            })
        },
      )
      .subscribe((status, error) => {
        logReactionSubscription('Kanal tepkileri', channelName, status, error)
        // Tek seferlik yeniden abonelik (2 sn sonra, cleanup guard'lı); döngü kurulmaz.
        if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !disposed && !retried) {
          retried = true
          retryTimer = setTimeout(() => {
            retryTimer = null
            if (disposed) return
            void supabase.removeChannel(current)
            connect()
          }, REACTION_RESUBSCRIBE_DELAY_MS)
        }
      })
    channel = current
  }

  connect()
  return () => {
    disposed = true
    if (retryTimer !== null) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
    if (channel) void supabase.removeChannel(channel)
  }
}

export function subscribeDmReactions(onChange: (change: ReactionChange) => void): () => void {
  if (!isSupabaseConfigured) return () => undefined
  let disposed = false
  let retried = false
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let channel: ReturnType<typeof supabase.channel> | null = null

  const connect = (): void => {
    const channelName = `vyrara-dm-reactions-${++dmReactionSubSeq}`
    const current = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'dm_reactions' },
        (payload) => {
          const row = payload.new as DmReactionRow
          if (row?.dm_message_id)
            onChange({
              eventType: 'INSERT',
              row: {
                messageKeyId: row.dm_message_id,
                user_id: row.user_id,
                emoji: row.emoji,
                custom_emoji_id: null,
              },
            })
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'dm_reactions' },
        (payload) => {
          const row = payload.old as Partial<DmReactionRow>
          if (row?.dm_message_id && row?.user_id && row?.emoji)
            onChange({
              eventType: 'DELETE',
              row: {
                messageKeyId: row.dm_message_id,
                user_id: row.user_id,
                emoji: row.emoji,
                custom_emoji_id: null,
              },
            })
        },
      )
      .subscribe((status, error) => {
        logReactionSubscription('DM tepkileri', channelName, status, error)
        if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !disposed && !retried) {
          retried = true
          retryTimer = setTimeout(() => {
            retryTimer = null
            if (disposed) return
            void supabase.removeChannel(current)
            connect()
          }, REACTION_RESUBSCRIBE_DELAY_MS)
        }
      })
    channel = current
  }

  connect()
  return () => {
    disposed = true
    if (retryTimer !== null) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
    if (channel) void supabase.removeChannel(channel)
  }
}
