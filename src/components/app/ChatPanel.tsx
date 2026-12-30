import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { AttachButton } from '@/components/app/AttachButton'
import { BrandMark } from '@/components/BrandMark'
import { Avatar } from '@/components/ui/Avatar'
import { MessageListSkeleton } from '@/components/ui/Skeleton'
import { EmojiAutocomplete } from '@/components/app/EmojiAutocomplete'
import { EmojiPicker } from '@/components/app/EmojiPicker'
import { TypingIndicator } from '@/components/app/TypingIndicator'
import { DeleteMessageModal } from '@/components/app/DeleteMessageModal'
import type { DeleteMessageTarget } from '@/components/app/DeleteMessageModal'
import { FileLimitModal } from '@/components/app/FileLimitModal'
import type { FileLimitInfo } from '@/components/app/FileLimitModal'
import { GifPicker } from '@/components/app/GifPicker'
import { MentionPicker } from '@/components/app/MentionPicker'
import { MessageActionSheet } from '@/components/app/MessageActionSheet'
import type { MessageContextTarget } from '@/components/app/MessageActionSheet'
import { ReportMessageModal } from '@/components/app/ReportMessageModal'
import type { ReportTarget } from '@/components/app/ReportMessageModal'
import { MessageContent } from '@/components/app/MessageContent'
import { ReactionPills, ReactionQuickBar } from '@/components/app/MessageReactions'
import { NotificationBell } from '@/components/app/NotificationBell'
import {
  FileTooLargeError,
  formatAttachmentMessage,
  uploadChatAttachment,
} from '@/lib/chat-upload'
import { errorMessage } from '@/lib/error-message'
import { formatMessageClock, formatMessageDateTime } from '@/lib/format'
import {
  dispatchMentionNotifications,
  extractMentionUsernames,
} from '@/lib/notifications'
import { useI18n } from '@/hooks/useI18n'
import { useTypingIndicator } from '@/hooks/useTypingIndicator'
import type { EmojiEntry } from '@/lib/emojis'
import {
  deleteMessage,
  loadMessages,
  sendMessage,
  subscribeToMessages,
  updateMessage,
} from '@/lib/messages'
import {
  createReactionBus,
  loadChannelReactions,
  setChannelReaction,
  subscribeChannelReactions,
} from '@/lib/reactions'
import type { ReactionBus } from '@/lib/reactions'
import { loadServerEmojis, subscribeServerEmojis } from '@/lib/custom-emojis'
import type { PickerAnchorRect } from '@/components/app/EmojiPicker'
import {
  applyReactionToggle,
  buildReactionsByMessage,
  reactionKey,
} from '@/types/custom-emoji'
import type {
  CustomEmoji,
  ReactionsByMessage,
  ReactionSelection,
} from '@/types/custom-emoji'
import type { ChatMessage } from '@/types/message'
import type { CustomRole } from '@/types/server-settings'
import type { Channel, WorkspaceMember } from '@/types/workspace'

interface ChatPanelProps {
  channel: Channel | null
  memberCount: number
  membersOpen: boolean
  onToggleMembers: () => void
  onOpenChannels: () => void
  onOpenProfile?: (member: WorkspaceMember) => void
  onNavigateServerChannel?: (serverId: string, channelId: string) => void
  onServerJoined?: (serverId: string) => void
  onGoToServer?: (serverId: string) => void
  members: WorkspaceMember[]
  /** Yazar adına rol rengi vermek için hesaplanmış birincil rol haritası (yoksa renksiz). */
  primaryRoleByUser?: ReadonlyMap<string, CustomRole>
  currentUserId: string | null
  currentUsername?: string | null
  configured: boolean
}

export function ChatPanel({
  channel,
  memberCount,
  membersOpen,
  onToggleMembers,
  onOpenChannels,
  onOpenProfile,
  onNavigateServerChannel,
  onServerJoined,
  onGoToServer,
  members,
  primaryRoleByUser,
  currentUserId,
  currentUsername,
  configured,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [composerPickerAnchor, setComposerPickerAnchor] = useState<PickerAnchorRect | null>(null)
  const [gifOpen, setGifOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [fileLimitInfo, setFileLimitInfo] = useState<FileLimitInfo | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [editBusy, setEditBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DeleteMessageTarget | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [sheetTarget, setSheetTarget] = useState<MessageContextTarget | null>(null)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reactionsByMessage, setReactionsByMessage] = useState<ReactionsByMessage>({})
  const [serverEmojis, setServerEmojis] = useState<CustomEmoji[]>([])
  const [reactionPicker, setReactionPicker] = useState<{
    messageId: string
    anchor: PickerAnchorRect
  } | null>(null)
  const [reactionBusyKeys, setReactionBusyKeys] = useState<ReadonlySet<string>>(new Set())
  const { t } = useI18n()
  const endRef = useRef<HTMLDivElement>(null)
  const composerInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const longPressTimerRef = useRef<number | null>(null)
  const reactionBusRef = useRef<ReactionBus | null>(null)

  const authors = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const currentAuthor = currentUserId ? authors.get(currentUserId) : null
  const isVoice = channel?.kind === 'voice'
  const channelId = channel?.id ?? null
  const serverId = channel?.server_id ?? null
  const customEmojiByName = useMemo(
    () => new Map(serverEmojis.map((emoji) => [emoji.name, emoji])),
    [serverEmojis],
  )
  const customEmojiById = useMemo(
    () => new Map(serverEmojis.map((emoji) => [emoji.id, emoji])),
    [serverEmojis],
  )
  const resolveReactionUserName = (userId: string) =>
    userId === currentUserId ? t('dm.you') : (authors.get(userId)?.display_name ?? t('common.member'))
  const { typingNames, notifyTyping, stopTyping } = useTypingIndicator(
    channelId ? `channel:${channelId}` : null,
    currentUserId,
    currentAuthor?.display_name ?? currentUsername ?? t('common.member'),
  )

  // Aktif sunucunun özel emojileri (picker + reaksiyon rozetleri + metin render'ı).
  useEffect(() => {
    if (!serverId) {
      setServerEmojis([])
      return
    }
    let active = true
    void loadServerEmojis(serverId)
      .then((rows) => {
        if (active) setServerEmojis(rows)
      })
      .catch(() => {
        if (active) setServerEmojis([])
      })
    const unsubscribeEmojis = subscribeServerEmojis(serverId, () => {
      void loadServerEmojis(serverId, true)
        .then((rows) => {
          if (active) setServerEmojis(rows)
        })
        .catch(() => undefined)
    })
    return () => {
      active = false
      unsubscribeEmojis()
    }
  }, [serverId])

  useEffect(() => {
    setMessages([])
    setReactionsByMessage({})
    setReactionPicker(null)
    setError(null)
    setPickerOpen(false)
    setEditingId(null)
    setDeleteTarget(null)
    setSheetTarget(null)
    if (!channelId) return

    let active = true
    let knownMessageIds: string[] = []
    // Delta-only: tepki olayları yalnızca ilgili mesajı günceller (full-reload yok).
    // Kaçırılan olaylar için güvenlik ağı yalnızca görünürlük/odak uzlaşmasıdır.
    const reconcileNow = () => {
      if (!active || knownMessageIds.length === 0) return
      void loadChannelReactions(knownMessageIds)
        .then((raw) => {
          if (active) setReactionsByMessage(buildReactionsByMessage(raw))
        })
        .catch(() => undefined)
    }
    const handleReconcileVisible = () => {
      if (document.visibilityState === 'visible') reconcileNow()
    }
    document.addEventListener('visibilitychange', handleReconcileVisible)
    window.addEventListener('focus', handleReconcileVisible)
    setLoadingMessages(true)
    void loadMessages(channelId)
      .then((rows) => {
        knownMessageIds = rows.map((row) => row.id)
        if (active) setMessages(rows)
        if (rows.length > 0) {
          void loadChannelReactions(rows.map((row) => row.id))
            .then((raw) => {
              if (!active) return
              setReactionsByMessage(buildReactionsByMessage(raw))
            })
            .catch((cause) => {
              console.error('[Vyrara] Tepkiler okunamadı:', errorMessage(cause, ''))
            })
        }
      })
      .finally(() => {
        if (active) setLoadingMessages(false)
      })

    const unsubscribe = subscribeToMessages(channelId, {
      onInsert: (message) => {
        if (!active) return
        if (!knownMessageIds.includes(message.id)) knownMessageIds = [...knownMessageIds, message.id]
        setMessages((current) =>
          current.some((item) => item.id === message.id) ? current : [...current, message],
        )
      },
      onUpdate: (message) => {
        if (!active) return
        setMessages((current) =>
          current.map((item) => (item.id === message.id ? message : item)),
        )
      },
      onDelete: (messageId) => {
        if (!active) return
        setMessages((current) => current.filter((item) => item.id !== messageId))
      },
    })

    const unsubscribeReactions = subscribeChannelReactions((change) => {
      if (!active || !change.row) return
      const row = change.row
      const selection: ReactionSelection = row.custom_emoji_id
        ? { kind: 'custom', customEmojiId: row.custom_emoji_id }
        : { kind: 'unicode', emoji: row.emoji ?? '' }
      setReactionsByMessage((current) =>
        applyReactionToggle(
          current,
          row.messageKeyId,
          row.user_id,
          selection,
          change.eventType === 'INSERT',
        ),
      )
    })

    // Broadcast sinyali: postgres_changes düşse bile tepki DB'den tazelenir.
    const reactionBus = createReactionBus(`vyrara-reactions-broadcast:${channelId}`)
    reactionBusRef.current = reactionBus
    const unsubscribeBroadcast = reactionBus.onSignal((signal) => {
      if (!active) return
      void loadChannelReactions([signal.messageKeyId])
        .then((raw) => {
          if (!active) return
          const built = buildReactionsByMessage(raw)
          setReactionsByMessage((prev) => ({
            ...prev,
            [signal.messageKeyId]: built[signal.messageKeyId] ?? [],
          }))
        })
        .catch(() => undefined)
    })

    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleReconcileVisible)
      window.removeEventListener('focus', handleReconcileVisible)
      unsubscribe()
      unsubscribeReactions()
      unsubscribeBroadcast()
      reactionBus.dispose()
      if (reactionBusRef.current === reactionBus) reactionBusRef.current = null
    }
  }, [channelId, configured])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function handleSend() {
    if (!channel || !currentUserId || !draft.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const message = await sendMessage(channel.id, currentUserId, draft)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
      void dispatchMentionNotifications({
        actorId: currentUserId,
        content: message.content,
        kind: 'mention',
        candidates: members,
        serverId: channel.server_id,
        channelId: channel.id,
        messageId: message.id,
      })
      setDraft('')
      setPickerOpen(false)
      stopTyping()
    } catch (cause) {
      setError(errorMessage(cause, t('chat.sendFailed')))
    } finally {
      setBusy(false)
    }
  }

  const mentionMatch = draft.match(/(?:^|\s)@([a-z0-9_]*)$/i)
  const mentionQuery = mentionMatch ? mentionMatch[1] : null
  const emojiMatch = !mentionQuery ? draft.match(/(?:^|\s):([a-z0-9_çğıöşü]{1,24})$/i) : null
  const emojiQuery = emojiMatch ? emojiMatch[1] : null

  function insertMention(username: string) {
    setDraft((current) => current.replace(/(^|\s)@[a-z0-9_]*$/i, `$1@${username} `))
  }

  function insertEmojiShortcode(entry: EmojiEntry) {
    setDraft((current) =>
      current.replace(/(^|\s):[a-z0-9_çğıöşü]{1,24}$/i, `$1${entry.emoji} `),
    )
  }

  function insertCustomShortcode(name: string) {
    setDraft((current) =>
      current.replace(/(^|\s):[a-z0-9_çğıöşü]{1,24}$/i, `$1:${name}: `),
    )
  }

  async function toggleReaction(messageId: string, selection: ReactionSelection) {
    if (!currentUserId) return
    const key = `${messageId}|${reactionKey(selection)}`
    if (reactionBusyKeys.has(key)) return
    const current = reactionsByMessage[messageId] ?? []
    const mine =
      currentUserId !== null &&
      current.some(
        (group) => group.key === reactionKey(selection) && group.userIds.includes(currentUserId),
      )
    setReactionBusyKeys((prev) => new Set(prev).add(key))
    setReactionsByMessage((prev) =>
      applyReactionToggle(prev, messageId, currentUserId, selection, !mine),
    )
    try {
      await setChannelReaction(messageId, currentUserId, selection, !mine)
      void reactionBusRef.current?.signal({
        messageKeyId: messageId,
        user_id: currentUserId,
        active: !mine,
      })
    } catch (cause) {
      // Ters toggle ile geri al (arada gelen uzak tepkileri ezme).
      setReactionsByMessage((prev) =>
        applyReactionToggle(prev, messageId, currentUserId, selection, mine),
      )
      setError(errorMessage(cause, t('reactions.saveFailed')))
    } finally {
      setReactionBusyKeys((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }
  }

  function openReactionPicker(
    messageId: string,
    event: { currentTarget: HTMLElement },
  ) {
    // Mobilde klavye açıkken tepki seçicisi açılmasın: önce odağı bırak, klavye kapansın.
    ;(document.activeElement as HTMLElement | null)?.blur()
    const rect = event.currentTarget.getBoundingClientRect()
    setReactionPicker({
      messageId,
      anchor: {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        width: rect.width,
      },
    })
  }

  async function handleSendDirect(content: string) {
    if (!channel || !currentUserId || !content.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const message = await sendMessage(channel.id, currentUserId, content)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
    } catch (cause) {
      setError(errorMessage(cause, t('chat.sendFailed')))
    } finally {
      setBusy(false)
    }
  }

  async function handleUploadFile(file: File | null | undefined) {
    if (!file || !channel || !currentUserId || uploading) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadChatAttachment(currentUserId, file)
      await handleSendDirect(formatAttachmentMessage(uploaded))
    } catch (cause) {
      if (cause instanceof FileTooLargeError) {
        setFileLimitInfo({ fileName: cause.fileName, fileSize: cause.fileSize })
      } else {
        setError(errorMessage(cause, t('common.uploadFailed')))
      }
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  function clearLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  function startEdit(message: ChatMessage) {
    setEditingId(message.id)
    setEditDraft(message.content)
  }

  async function handleSaveEdit(messageId: string) {
    if (!currentUserId || editBusy) return
    const clean = editDraft.trim()
    if (!clean) return
    setEditBusy(true)
    setError(null)
    try {
      const updated = await updateMessage(messageId, currentUserId, clean)
      setMessages((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      setEditingId(null)
      setEditDraft('')
    } catch (cause) {
      setError(errorMessage(cause, t('chat.updateFailed')))
    } finally {
      setEditBusy(false)
    }
  }

  function openDeleteFor(message: ChatMessage) {
    const author = authors.get(message.author_id)
    setDeleteTarget({
      id: message.id,
      content: message.content,
      created_at: message.created_at,
      authorName: author?.display_name ?? t('common.member'),
      authorAvatar: author?.avatar_url ?? null,
      authorStatus: author?.status ?? 'online',
    })
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !currentUserId || deleteBusy) return
    setDeleteBusy(true)
    setError(null)
    try {
      await deleteMessage(deleteTarget.id, currentUserId)
      setMessages((current) => current.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (cause) {
      setError(errorMessage(cause, t('chat.deleteFailed')))
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <section className="chat-pane" aria-label={t('chat.paneAria')}>
      <header className="chat-pane__head">
        <button
          className="icon-button chat-pane__mobile-trigger"
          type="button"
          title={t('chat.channelsTitle')}
          aria-label={t('chat.openChannels')}
          onClick={onOpenChannels}
        >
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>
        <i className={`fa-solid ${isVoice ? 'fa-volume-high' : 'fa-hashtag'}`} aria-hidden="true" />
        <strong>{channel?.name ?? 'kanal-yok'}</strong>
        {channel?.topic && (
          <>
            <span className="chat-pane__divider" aria-hidden="true" />
            <span className="chat-pane__topic">{channel.topic}</span>
          </>
        )}
        <span className="chat-pane__head-right">
          <NotificationBell onNavigateServerChannel={onNavigateServerChannel} />
          <button
            className={`icon-button ${membersOpen ? 'is-active' : ''}`}
            type="button"
            title={t('chat.toggleMembers')}
            aria-label={t('chat.toggleMembers')}
            aria-pressed={membersOpen}
            onClick={onToggleMembers}
          >
            <i className="fa-solid fa-users" aria-hidden="true" />
          </button>
        </span>
      </header>

      <div className="chat-pane__body">
        {channel ? (
          <div className="channel-intro">
            <div className={`channel-intro__mark ${isVoice ? 'is-voice' : ''}`}>
              <i
                className={`fa-solid ${isVoice ? 'fa-volume-high' : 'fa-hashtag'}`}
                aria-hidden="true"
              />
            </div>
            <h2>{isVoice ? t('chat.voiceChannel') : `#${channel.name}`}</h2>
            <p>{channel.topic ?? t('chat.noTopic')}</p>
            <span className="channel-intro__meta">
              {t('chat.membersConnected').replace('{n}', String(memberCount))}
            </span>
          </div>
        ) : (
          <div className="channel-intro">
            <div className="channel-intro__mark">
              <i className="fa-solid fa-hashtag" aria-hidden="true" />
            </div>
            <h2>{t('chat.noChannel')}</h2>
            <p>{configured ? t('chat.noChannelLead') : t('chat.noSupabaseChannels')}</p>
          </div>
        )}

        {channel && (
          <div className="message-list" aria-live="polite">
            {loadingMessages ? (
              <MessageListSkeleton />
            ) : messages.length === 0 ? (
              <div className="message-empty">
                <BrandMark size={42} />
                <span>{configured ? t('chat.quiet') : t('chat.noSupabaseMessages')}</span>
              </div>
            ) : (
              messages.map((message, index) => {
                const author = authors.get(message.author_id)
                const previous = messages[index - 1]
                const grouped = previous?.author_id === message.author_id
                const own = message.author_id === currentUserId
                const isEditing = editingId === message.id
                const isMentioned = Boolean(
                  currentUsername &&
                  extractMentionUsernames(message.content).includes(currentUsername.toLowerCase()),
                )
                return (
                  <article
                    key={message.id}
                    className={`message ${grouped ? 'is-grouped' : ''} ${own ? 'is-own' : ''} ${isEditing ? 'is-editing' : ''} ${isMentioned ? 'is-mentioned' : ''}`}
                    onContextMenu={(event) => {
                      event.preventDefault()
                      const rect = event.currentTarget.getBoundingClientRect()
                      setSheetTarget({
                        id: message.id,
                        content: message.content,
                        own,
                        anchorRect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width },
                      })
                    }}
                    onTouchStart={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      clearLongPress()
                      longPressTimerRef.current = window.setTimeout(() => {
                        setSheetTarget({
                          id: message.id,
                          content: message.content,
                          own,
                          anchorRect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width },
                        })
                      }, 550)
                    }}
                    onTouchEnd={clearLongPress}
                    onTouchMove={clearLongPress}
                    onTouchCancel={clearLongPress}
                  >
                    {author && onOpenProfile ? (
                      <button
                        type="button"
                        className="message__avatar-trigger"
                        aria-label={t('common.openProfileOf').replace('{name}', author.display_name)}
                        onClick={() => onOpenProfile(author)}
                      >
                        <Avatar
                          className={`message__avatar status-${author.status}`}
                          src={author.avatar_url}
                          name={author.display_name}
                          status={author.status}
                          showStatus
                          size={40}
                        />
                      </button>
                    ) : (
                      <Avatar
                        className={`message__avatar status-${author?.status ?? 'online'}`}
                        src={author?.avatar_url}
                        name={author?.display_name ?? '?'}
                        status={author?.status ?? 'online'}
                        showStatus
                        size={40}
                      />
                    )}
                    {grouped && (
                      <time
                        className="message__hover-time"
                        dateTime={message.created_at}
                        title={formatMessageDateTime(message.created_at)}
                        aria-hidden="true"
                      >
                        {formatMessageClock(message.created_at)}
                      </time>
                    )}
                    <div className="message__content">
                      {!grouped && (
                        <header className="message__meta">
                          {author && onOpenProfile ? (
                            <button
                              type="button"
                              className="message__author-btn"
                              style={
                                primaryRoleByUser?.get(author.id)
                                  ? { color: primaryRoleByUser.get(author.id)!.color }
                                  : undefined
                              }
                              onClick={() => onOpenProfile(author)}
                            >
                              {author.display_name}
                            </button>
                          ) : (
                            <strong
                              style={
                                author && primaryRoleByUser?.get(author.id)
                                  ? { color: primaryRoleByUser.get(author.id)!.color }
                                  : undefined
                              }
                            >
                              {author?.display_name ?? t('common.member')}
                            </strong>
                          )}
                          <time dateTime={message.created_at}>
                            {formatMessageDateTime(message.created_at)}
                          </time>
                          {message.edited_at && (
                            <span className="message__edited">{t('common.edited')}</span>
                          )}
                        </header>
                      )}
                      {isEditing ? (
                        <div className="message-edit">
                          <input
                            className="message-edit__input"
                            type="text"
                            value={editDraft}
                            maxLength={4000}
                            autoFocus
                            onChange={(event) => setEditDraft(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault()
                                void handleSaveEdit(message.id)
                              } else if (event.key === 'Escape') {
                                setEditingId(null)
                              }
                            }}
                          />
                          <div className="message-edit__actions">
                            <button
                              type="button"
                              className="message-edit__btn"
                              onClick={() => setEditingId(null)}
                              disabled={editBusy}
                            >
                              {t('common.cancel')}
                            </button>
                            <button
                              type="button"
                              className="message-edit__btn is-save"
                              onClick={() => void handleSaveEdit(message.id)}
                              disabled={editBusy || !editDraft.trim()}
                            >
                              {t('settings.save')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <MessageContent
                            content={message.content}
                            mediaMeta={{
                              authorName: author?.display_name ?? t('common.member'),
                              authorUsername: author?.username ?? null,
                              authorAvatar: author?.avatar_url ?? null,
                              createdAt: message.created_at,
                              onAuthorClick:
                                author && onOpenProfile ? () => onOpenProfile(author) : undefined,
                            }}
                            onMentionClick={(handle) => {
                              const found = members.find(
                                (item) => item.username.toLowerCase() === handle,
                              )
                              if (found && onOpenProfile) onOpenProfile(found)
                            }}
                            customEmojiByName={customEmojiByName}
                            onServerJoined={onServerJoined}
                            onGoToServer={onGoToServer}
                          />
                          <ReactionPills
                            groups={reactionsByMessage[message.id] ?? []}
                            currentUserId={currentUserId}
                            resolveCustomEmoji={(emojiId) => customEmojiById.get(emojiId) ?? null}
                            resolveUserName={resolveReactionUserName}
                            onToggle={(selection) => void toggleReaction(message.id, selection)}
                          />
                          {grouped && message.edited_at && (
                            <span className="message__edited">{t('common.edited')}</span>
                          )}
                        </>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="message__toolbar" role="toolbar" aria-label={t('common.messageActions')}>
                        <ReactionQuickBar
                          onQuickToggle={(emoji) =>
                            void toggleReaction(message.id, { kind: 'unicode', emoji })
                          }
                          onOpenPicker={(event) => openReactionPicker(message.id, event)}
                        />
                        {own && (
                          <button
                            type="button"
                            className="message__tool-btn"
                            title={t('common.editMessage')}
                            aria-label={t('common.editMessage')}
                            onClick={() => startEdit(message)}
                          >
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="message__tool-btn"
                          title={t('common.copyText')}
                          aria-label={t('common.copyText')}
                          onClick={() => void navigator.clipboard.writeText(message.content)}
                        >
                          <i className="fa-regular fa-copy" aria-hidden="true" />
                        </button>
                        {!own && (
                          <button
                            type="button"
                            className="message__tool-btn"
                            title={t('report.action')}
                            aria-label={t('report.action')}
                            onClick={() =>
                              setReportTarget({
                                messageId: message.id,
                                authorId: message.author_id,
                                authorName: author?.display_name ?? t('common.member'),
                                authorAvatar: author?.avatar_url ?? null,
                                content: message.content,
                                createdAt: message.created_at,
                                serverId,
                                channelId,
                              })
                            }
                          >
                            <i className="fa-solid fa-flag" aria-hidden="true" />
                          </button>
                        )}
                        {own && (
                          <button
                            type="button"
                            className="message__tool-btn is-danger"
                            title={t('common.deleteMessage')}
                            aria-label={t('common.deleteMessage')}
                            onClick={() => openDeleteFor(message)}
                          >
                            <i className="fa-solid fa-trash-can" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                )
              })
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <TypingIndicator names={typingNames} />

      <div className="composer">
        <EmojiAutocomplete
          query={emojiQuery}
          onSelect={insertEmojiShortcode}
          onSelectCustom={(emoji) => insertCustomShortcode(emoji.name)}
          customEmojis={serverEmojis}
          onClose={() => setDraft((current) => current.replace(/:[a-z0-9_çğıöşü]{1,24}$/i, ''))}
        />
        <MentionPicker
          query={mentionQuery}
          candidates={members}
          onSelect={insertMention}
        />
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            void handleUploadFile(file)
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="*/*"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            void handleUploadFile(file)
          }}
        />
        <AttachButton
          disabled={!configured || !channel || isVoice}
          uploading={uploading}
          onPickImage={() => imageInputRef.current?.click()}
          onPickFile={() => fileInputRef.current?.click()}
        />
        <button
          className={`composer__emoji ${pickerOpen ? 'is-active' : ''}`}
          type="button"
          data-picker-trigger="emoji"
          title={t('common.emojiSelect')}
          aria-label={t('common.emojiSelect')}
          aria-expanded={pickerOpen}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            setComposerPickerAnchor({
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left,
              right: rect.right,
              width: rect.width,
            })
            setGifOpen(false)
            // Mobilde klavyeyi kapat: seçici açıkken resize ile kapanıyordu.
            if (!pickerOpen) (document.activeElement as HTMLElement | null)?.blur()
            setPickerOpen(!pickerOpen)
          }}
        >
          <i className="fa-regular fa-face-smile" aria-hidden="true" />
        </button>
        <button
          className={`composer__tool composer__gif-btn ${gifOpen ? 'is-active' : ''}`}
          type="button"
          data-picker-trigger="gif"
          title={t('common.gifSend')}
          aria-label={t('common.gifSelect')}
          aria-expanded={gifOpen}
          disabled={!configured || !channel || isVoice}
          onClick={() => {
            setPickerOpen(false)
            if (!gifOpen) (document.activeElement as HTMLElement | null)?.blur()
            setGifOpen(!gifOpen)
          }}
        >
          <i className="fa-solid fa-film" aria-hidden="true" />
          <span>GIF</span>
        </button>
        <input
          ref={composerInputRef}
          className="composer__input"
          type="text"
          value={draft}
          onChange={(event) => {
            const val = event.target.value
            setDraft(val)
            if (val.trim()) notifyTyping()
            else stopTyping()
          }}
          onKeyDown={handleKeyDown}
          onPaste={(event) => {
            const file = event.clipboardData?.files?.[0]
            if (file) {
              event.preventDefault()
              void handleUploadFile(file)
            }
          }}
          placeholder={configured && channel ? `${t('chat.placeholder')}...` : t('chat.connecting')}
          aria-label={t('chat.messageAria')}
          disabled={!configured || !channel || isVoice}
          maxLength={4000}
        />
        <button
          className="composer__send"
          type="button"
          title={t('common.send')}
          aria-label={t('common.send')}
          disabled={!configured || !channel || !draft.trim() || busy || isVoice}
          onClick={() => void handleSend()}
        >
          {busy ? (
            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
          ) : (
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
          )}
        </button>

        {pickerOpen && (
          <EmojiPicker
            anchorRect={composerPickerAnchor}
            sticky
            customEmojis={serverEmojis}
            onSelect={(emoji) => {
              setDraft((current) => current + emoji)
              setPickerOpen(false)
              composerInputRef.current?.focus({ preventScroll: true })
            }}
            onSelectCustom={(emoji) => {
              setDraft((current) => `${current}:${emoji.name}: `)
              setPickerOpen(false)
              composerInputRef.current?.focus({ preventScroll: true })
            }}
            onClose={() => setPickerOpen(false)}
          />
        )}

        {gifOpen && (
          <GifPicker
            onSelect={(gifUrl) => void handleSendDirect(gifUrl)}
            onClose={() => setGifOpen(false)}
          />
        )}
      </div>

      {error && (
        <div className="composer-error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
        </div>
      )}

      {reactionPicker && (
        <EmojiPicker
          anchorRect={reactionPicker.anchor}
          customEmojis={serverEmojis}
          onSelectUnicode={(emoji) => {
            void toggleReaction(reactionPicker.messageId, { kind: 'unicode', emoji })
            setReactionPicker(null)
          }}
          onSelectCustom={(emoji) => {
            void toggleReaction(reactionPicker.messageId, {
              kind: 'custom',
              customEmojiId: emoji.id,
            })
            setReactionPicker(null)
          }}
          onClose={() => setReactionPicker(null)}
        />
      )}

      <MessageActionSheet
        target={sheetTarget}
        onClose={() => setSheetTarget(null)}
        onReact={(target) => {
          const anchor =
            target.anchorRect ??
            {
              top: window.innerHeight * 0.4,
              bottom: window.innerHeight * 0.4 + 40,
              left: 16,
              right: 376,
              width: 360,
            }
          ;(document.activeElement as HTMLElement | null)?.blur()
          setReactionPicker({ messageId: target.id, anchor })
        }}
        onQuickReact={(target, emoji) =>
          void toggleReaction(target.id, { kind: 'unicode', emoji })
        }
        onEdit={(target) => {
          const msg = messages.find((item) => item.id === target.id)
          if (msg) startEdit(msg)
        }}
        onDelete={(target) => {
          const msg = messages.find((item) => item.id === target.id)
          if (msg) openDeleteFor(msg)
        }}
        onCopy={(content) => void navigator.clipboard.writeText(content)}
        onReport={(target) => {
          const msg = messages.find((item) => item.id === target.id)
          if (!msg) return
          const msgAuthor = authors.get(msg.author_id)
          setReportTarget({
            messageId: msg.id,
            authorId: msg.author_id,
            authorName: msgAuthor?.display_name ?? t('common.member'),
            authorAvatar: msgAuthor?.avatar_url ?? null,
            content: msg.content,
            createdAt: msg.created_at,
            serverId,
            channelId,
          })
        }}
      />

      <ReportMessageModal
        target={reportTarget}
        reporterId={currentUserId}
        onClose={() => setReportTarget(null)}
      />

      <DeleteMessageModal
        target={deleteTarget}
        busy={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <FileLimitModal info={fileLimitInfo} onClose={() => setFileLimitInfo(null)} />
    </section>
  )
}
