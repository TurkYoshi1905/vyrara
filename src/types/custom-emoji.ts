/** `public.server_emojis` satırının istemci tarafındaki karşılığı (v0.1.6). */
export interface CustomEmoji {
  id: string
  server_id: string
  name: string
  storage_path: string
  image_url: string
  created_by: string | null
  created_at: string
}

/** Bir mesaja verilen tek tepkinin ham satırı (kanal veya DM). */
export interface RawReaction {
  messageKeyId: string
  user_id: string
  emoji: string | null
  custom_emoji_id: string | null
}

/** Aynı emoji tepkisini veren kullanıcıların gruplu hâli. */
export interface ReactionGroup {
  /** `u:<emoji>` veya `c:<customEmojiId>` */
  key: string
  emoji: string | null
  customEmojiId: string | null
  userIds: string[]
}

export type ReactionSelection =
  | { kind: 'unicode'; emoji: string }
  | { kind: 'custom'; customEmojiId: string }

export function reactionKey(selection: ReactionSelection): string {
  return selection.kind === 'unicode' ? `u:${selection.emoji}` : `c:${selection.customEmojiId}`
}

export function groupReactions(rows: RawReaction[]): Array<ReactionGroup & { messageId: string }> {
  const groups = new Map<string, ReactionGroup & { messageId: string }>()
  for (const row of rows) {
    const groupKey = row.emoji ? `u:${row.emoji}` : `c:${row.custom_emoji_id ?? ''}`
    const mapKey = `${row.messageKeyId}|${groupKey}`
    const existing = groups.get(mapKey)
    if (existing) {
      if (!existing.userIds.includes(row.user_id)) existing.userIds.push(row.user_id)
    } else {
      groups.set(mapKey, {
        key: groupKey,
        messageId: row.messageKeyId,
        emoji: row.emoji,
        customEmojiId: row.custom_emoji_id,
        userIds: [row.user_id],
      })
    }
  }
  return Array.from(groups.values())
}

export type ReactionsByMessage = Record<string, ReactionGroup[]>

/** Ham tepki satırlarından mesaj bazlı haritayı kurar (ilk yükleme + realtime uzlaşması ortak kullanır). */
export function buildReactionsByMessage(rows: RawReaction[]): ReactionsByMessage {
  const byMessage: ReactionsByMessage = {}
  for (const group of groupReactions(rows)) {
    const { messageId, ...rest } = group
    byMessage[messageId] = [...(byMessage[messageId] ?? []), rest]
  }
  return byMessage
}

export function applyReactionToggle(
  current: ReactionsByMessage,
  messageId: string,
  userId: string,
  selection: ReactionSelection,
  active: boolean,
): ReactionsByMessage {
  const key = reactionKey(selection)
  const groups = current[messageId] ?? []
  const index = groups.findIndex((group) => group.key === key)
  let nextGroups: ReactionGroup[]

  if (active) {
    if (index === -1) {
      nextGroups =
        selection.kind === 'unicode'
          ? [...groups, { key, emoji: selection.emoji, customEmojiId: null, userIds: [userId] }]
          : [
              ...groups,
              { key, emoji: null, customEmojiId: selection.customEmojiId, userIds: [userId] },
            ]
    } else {
      const group = groups[index]
      nextGroups = group.userIds.includes(userId)
        ? groups
        : groups.map((item, idx) =>
            idx === index ? { ...item, userIds: [...item.userIds, userId] } : item,
          )
    }
  } else if (index === -1) {
    nextGroups = groups
  } else {
    const group = groups[index]
    const remaining = group.userIds.filter((id) => id !== userId)
    nextGroups =
      remaining.length === 0
        ? groups.filter((_, idx) => idx !== index)
        : groups.map((item, idx) => (idx === index ? { ...item, userIds: remaining } : item))
  }

  return { ...current, [messageId]: nextGroups }
}
