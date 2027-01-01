import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { Avatar } from '@/components/ui/Avatar'
import { FriendListSkeleton, MessageListSkeleton } from '@/components/ui/Skeleton'
import { CreateServerModal } from '@/components/app/CreateServerModal'
import { DeleteDmModal } from '@/components/app/DeleteDmModal'
import { FileLimitModal } from '@/components/app/FileLimitModal'
import type { FileLimitInfo } from '@/components/app/FileLimitModal'
import { AttachButton } from '@/components/app/AttachButton'
import { GifPicker } from '@/components/app/GifPicker'
import { MentionPicker } from '@/components/app/MentionPicker'
import { NotificationBell } from '@/components/app/NotificationBell'
import { PermissionOnboardingModal } from '@/components/app/PermissionOnboardingModal'
import { ProfileModal } from '@/components/app/ProfileModal'
import { RulesConsentModal } from '@/components/app/RulesConsentModal'
import { UpdateNotesModal } from '@/components/app/UpdateNotesModal'
import { UserPanel } from '@/components/app/UserPanel'
import { UserProfileModal } from '@/components/app/UserProfileModal'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { EmojiAutocomplete } from '@/components/app/EmojiAutocomplete'
import { EmojiPicker } from '@/components/app/EmojiPicker'
import { TypingIndicator } from '@/components/app/TypingIndicator'
import { CreateGroupDmModal, GroupMembersPanel } from '@/components/app/GroupDm'
import { DeleteMessageModal } from '@/components/app/DeleteMessageModal'
import type { DeleteMessageTarget } from '@/components/app/DeleteMessageModal'
import { MessageActionSheet } from '@/components/app/MessageActionSheet'
import type { MessageContextTarget } from '@/components/app/MessageActionSheet'
import { ReportMessageModal } from '@/components/app/ReportMessageModal'
import type { ReportTarget } from '@/components/app/ReportMessageModal'
import { MessageContent } from '@/components/app/MessageContent'
import { ReactionPills, ReactionQuickBar } from '@/components/app/MessageReactions'
import type { PickerAnchorRect } from '@/components/app/EmojiPicker'
import { ServerRail } from '@/components/app/ServerRail'
import { useAuth } from '@/context/auth-context'
import { setManualStatusPreference, useAutoPresence } from '@/hooks/useAutoPresence'
import { useI18n } from '@/hooks/useI18n'
import { useSwipeNavigation } from '@/hooks/useSwipeNavigation'
import { useTypingIndicator } from '@/hooks/useTypingIndicator'
import type { EmojiEntry } from '@/lib/emojis'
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
import {
  cancelFriendRequest,
  deleteDmConversation,
  deleteDmMessage,
  ensureDmChannel,
  loadDmConversations,
  loadDmMessages,
  loadFriends,
  loadOutgoingRequests,
  loadRequests,
  removeFriend,
  respondFriendRequest,
  sendDmMessage,
  sendFriendRequest,
  subscribeDmMessages,
  updateDmMessage,
} from '@/lib/social'
import {
  createReactionBus,
  loadDmReactions,
  setDmReaction,
  subscribeDmReactions,
} from '@/lib/reactions'
import type { ReactionBus } from '@/lib/reactions'
import { applyReactionToggle, buildReactionsByMessage } from '@/types/custom-emoji'
import type { ReactionsByMessage } from '@/types/custom-emoji'
import {
  addGroupMember,
  createGroupDm,
  deleteGroupDm,
  groupDmErrorCode,
  leaveGroupDm,
  loadGroupDm,
  loadGroupDms,
  removeGroupMember,
  renameGroupDm,
  subscribeGroupDm,
} from '@/lib/group-dm'
import type { GroupDm } from '@/lib/group-dm'
import { loadEffectivePresence } from '@/lib/presence'
import { supabase } from '@/lib/supabase'
import { createServer, importServerTemplate, invalidateWorkspace, loadWorkspace, reorderServers } from '@/lib/workspace'
import type { TranslationKey } from '@/i18n'
import type { DmMessage, FriendView, RequestView } from '@/lib/social'
import type { MemberStatus, Server } from '@/types/workspace'
import '@/styles/workspace.css'
import '@/styles/overlay.css'

export function DirectMessagesPage() {
  const { user, profile, refreshProfile } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [servers, setServers] = useState<Server[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileTarget, setProfileTarget] = useState<FriendView | null>(null)
  const [listFilter, setListFilter] = useState<'all' | 'online' | 'requests'>('all')
  const [friends, setFriends] = useState<FriendView[]>([])
  const [dmPeers, setDmPeers] = useState<FriendView[]>([])
  const [loadingFriends, setLoadingFriends] = useState(true)
  const [loadingDm, setLoadingDm] = useState(false)
  const [requests, setRequests] = useState<RequestView[]>([])
  const [outgoingRequests, setOutgoingRequests] = useState<RequestView[]>([])
  const [deleteDmTarget, setDeleteDmTarget] = useState<FriendView | null>(null)
  const [deleteDmBusy, setDeleteDmBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [username, setUsername] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [active, setActive] = useState<FriendView | null>(null)
  const [groups, setGroups] = useState<GroupDm[]>([])
  const [activeGroup, setActiveGroup] = useState<GroupDm | null>(null)
  const [groupPanelOpen, setGroupPanelOpen] = useState(false)
  const [groupCreateOpen, setGroupCreateOpen] = useState(false)
  const [groupBusy, setGroupBusy] = useState(false)
  const [ownStatus, setOwnStatus] = useState<MemberStatus | null>(null)
  const [dmId, setDmId] = useState<string | null>(null)
  const [messages, setMessages] = useState<DmMessage[]>([])
  const [draft, setDraft] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [composerPickerAnchor, setComposerPickerAnchor] = useState<PickerAnchorRect | null>(null)
  const [gifOpen, setGifOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [fileLimitInfo, setFileLimitInfo] = useState<FileLimitInfo | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const swipeHandlers = useSwipeNavigation({
    onSwipeRight: () => {
      if (mobileView === 'chat') setMobileView('list')
    },
    onSwipeLeft: () => {
      if (mobileView === 'list' && dmId) setMobileView('chat')
    },
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [editBusy, setEditBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DeleteMessageTarget | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [sheetTarget, setSheetTarget] = useState<MessageContextTarget | null>(null)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [dmReactions, setDmReactions] = useState<ReactionsByMessage>({})
  const [reactionPicker, setReactionPicker] = useState<{
    messageId: string
    anchor: PickerAnchorRect
  } | null>(null)
  const [dmReactionBusyKeys, setDmReactionBusyKeys] = useState<ReadonlySet<string>>(new Set())
  const dmReactionBusRef = useRef<ReactionBus | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const composerInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const longPressTimerRef = useRef<number | null>(null)

  const loadServers = useCallback(async () => {
    if (!user) return
    const next = await loadWorkspace(user.id)
    setServers(next.servers)
  }, [user])

  useEffect(() => {
    void loadServers().catch((cause) =>
      setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorServers')) }),
    )
  }, [loadServers, t])

  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel(`vyrara-dm-servers:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'servers' },
        (payload) => {
          const updated = payload.new as Server
          setServers((current) =>
            current.map((srv) => (srv.id === updated.id ? { ...srv, ...updated } : srv)),
          )
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user])

  const refresh = useCallback(async () => {
    if (!user) return
    const [nextFriends, nextDmPeers, nextRequests, nextOutgoing, nextGroups] = await Promise.all([
      loadFriends(user.id),
      loadDmConversations(user.id),
      loadRequests(user.id),
      loadOutgoingRequests(user.id),
      loadGroupDms().catch(() => [] as GroupDm[]),
    ])
    setFriends(nextFriends)
    setDmPeers(nextDmPeers)
    setRequests(nextRequests)
    setOutgoingRequests(nextOutgoing)
    setGroups(nextGroups)

    const merged = new Map<string, FriendView>()
    for (const f of nextFriends) merged.set(f.id, f)
    for (const p of nextDmPeers) {
      if (!merged.has(p.id)) merged.set(p.id, p)
    }

    const handle = searchParams.get('user')
    if (handle) {
      const found = Array.from(merged.values()).find(
        (friend) => friend.username === handle.toLowerCase(),
      )
      if (found) {
        setActive(found)
        setActiveGroup(null)
        setMobileView('chat')
      }
    }
  }, [user, searchParams])

  // Arkadaşlık istekleri, arkadaşlıklar, DM kanalları ve profil durumları canlı güncellenir.
  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel(`vyrara-social-live:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friend_requests' },
        () => {
          void refresh().catch(() => undefined)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friendships' },
        () => {
          void refresh().catch(() => undefined)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dm_channels' },
        () => {
          void refresh().catch(() => undefined)
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          const updated = payload.new as {
            id?: string
            status?: MemberStatus
            last_device?: 'desktop' | 'mobile' | null
            display_name?: string
            avatar_url?: string | null
          }
          if (!updated?.id) return
          // Durum (status/last_device) profiles'tan ham alınmaz; canlı oturumdan hesaplanır
          // (bayat manuel değer çevrimdışı kullanıcıyı çevrimiçi/dnd gösterirdi).
          const patchList = (list: FriendView[]) =>
            list.map((item) =>
              item.id === updated.id
                ? {
                    ...item,
                    display_name: updated.display_name ?? item.display_name,
                    avatar_url:
                      updated.avatar_url !== undefined ? updated.avatar_url : item.avatar_url,
                  }
                : item,
            )
          setFriends(patchList)
          setDmPeers(patchList)
          setActive((curr) =>
            curr && curr.id === updated.id
              ? {
                  ...curr,
                  display_name: updated.display_name ?? curr.display_name,
                  avatar_url:
                    updated.avatar_url !== undefined ? updated.avatar_url : curr.avatar_url,
                }
              : curr,
          )
          void loadEffectivePresence([updated.id])
            .then((presence) => {
              const effective = presence.get(updated.id!)
              if (!effective) return
              const patchStatus = (list: FriendView[]) =>
                list.map((item) =>
                  item.id === updated.id
                    ? {
                        ...item,
                        status: effective.status,
                        last_device: effective.last_device ?? item.last_device,
                      }
                    : item,
                )
              setFriends(patchStatus)
              setDmPeers(patchStatus)
              setActive((curr) =>
                curr && curr.id === updated.id
                  ? {
                      ...curr,
                      status: effective.status,
                      last_device: effective.last_device ?? curr.last_device,
                    }
                  : curr,
              )
            })
            .catch(() => undefined)
          if (updated.id === user.id) {
            void refreshProfile()
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user, refresh, refreshProfile])

  // Canlı presence: arkadaş/DM durumları oturum değişikliklerinde ve süre dolumlarında tazelenir.
  useEffect(() => {
    if (!user) return
    let debounceTimer: number | null = null
    const schedule = () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer)
      debounceTimer = window.setTimeout(() => void refresh().catch(() => undefined), 1000)
    }
    const channel = supabase
      .channel(`vyrara-dm-presence:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'presence_sessions' },
        schedule,
      )
      .subscribe()
    const interval = window.setInterval(schedule, 30_000)
    const handleVisible = () => {
      if (document.visibilityState === 'visible') schedule()
    }
    document.addEventListener('visibilitychange', handleVisible)
    window.addEventListener('focus', handleVisible)
    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisible)
      window.removeEventListener('focus', handleVisible)
      void supabase.removeChannel(channel)
    }
  }, [user, refresh])

  useEffect(() => {
    if (!user) return
    setLoadingFriends(true)
    void refresh()
      .catch((cause) =>
        setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorFriends')) }),
      )
      .finally(() => setLoadingFriends(false))
  }, [user, refresh, t])

  useEffect(() => {
    if ((!active && !activeGroup) || !user) return
    let alive = true
    let knownMessageIds: string[] = []
    let unsubscribe: (() => void) | undefined
    let reactionBus: ReactionBus | null = null
    let unsubscribeBroadcast: (() => void) | undefined
    // Delta-only: tepki olayları yalnızca ilgili mesajı günceller (full-reload yok).
    // Kaçırılan olaylar için güvenlik ağı yalnızca görünürlük/odak uzlaşmasıdır.
    const reconcileNow = () => {
      if (!alive || knownMessageIds.length === 0) return
      void loadDmReactions(knownMessageIds)
        .then((raw) => {
          if (alive) setDmReactions(buildReactionsByMessage(raw))
        })
        .catch(() => undefined)
    }
    const handleReconcileVisible = () => {
      if (document.visibilityState === 'visible') reconcileNow()
    }
    document.addEventListener('visibilitychange', handleReconcileVisible)
    window.addEventListener('focus', handleReconcileVisible)
    // Tepki aboneliği kanal kimliğine bağlı değildir; yükleme beklemez ve
    // load başarısız olsa bile realtime yaşamaya devam eder.
    const unsubscribeReactions = subscribeDmReactions((change) => {
      if (!alive || !change.row) return
      const row = change.row
      setDmReactions((current) =>
        applyReactionToggle(
          current,
          row.messageKeyId,
          row.user_id,
          { kind: 'unicode', emoji: row.emoji ?? '' },
          change.eventType === 'INSERT',
        ),
      )
    })
    const subscribeMessagesFor = (id: string): void => {
      if (!alive || unsubscribe) return
      unsubscribe = subscribeDmMessages(id, {
        onInsert: (message) => {
          if (!alive) return
          if (!knownMessageIds.includes(message.id))
            knownMessageIds = [...knownMessageIds, message.id]
          setMessages((current) =>
            current.some((item) => item.id === message.id) ? current : [...current, message],
          )
        },
        onUpdate: (message) => {
          if (!alive) return
          setMessages((current) =>
            current.map((item) => (item.id === message.id ? message : item)),
          )
        },
        onDelete: (messageId) => {
          if (!alive) return
          setMessages((current) => current.filter((item) => item.id !== messageId))
        },
      })
    }
    // Grup kanal kimliği senkron bilinir; 1-1 DM'de abonelik, kimlik
    // çözülür çözülmez ancak loadDmMessages tamamlanmadan kurulur (aşağıda).
    if (activeGroup) subscribeMessagesFor(activeGroup.id)
    setDmId(null)
    setMessages([])
    setDmReactions({})
    setReactionPicker(null)
    setLoadingDm(true)
    const openingChannel = activeGroup
      ? Promise.resolve(activeGroup.id)
      : ensureDmChannel(user.id, active!.id)
    void openingChannel
      .then(async (id) => {
        // Broadcast tepki sinyali: postgres_changes düşse bile ilgili mesajın
        // tepkileri DB'den tazelenir (grup DM dahil, kanal kimliği aynıdır).
        if (!reactionBus) {
          reactionBus = createReactionBus(`vyrara-dm-reactions-broadcast:${id}`)
          dmReactionBusRef.current = reactionBus
          unsubscribeBroadcast = reactionBus.onSignal((signal) => {
            if (!alive) return
            void loadDmReactions([signal.messageKeyId])
              .then((raw) => {
                if (!alive) return
                const built = buildReactionsByMessage(raw)
                setDmReactions((prev) => ({
                  ...prev,
                  [signal.messageKeyId]: built[signal.messageKeyId] ?? [],
                }))
              })
              .catch(() => undefined)
          })
          if (!alive) {
            unsubscribeBroadcast()
            unsubscribeBroadcast = undefined
            reactionBus.dispose()
            reactionBus = null
            if (dmReactionBusRef.current) dmReactionBusRef.current = null
          }
        }
        // Mesaj aboneliği yüklemeden ÖNCE kurulur; load hata verirse bile yaşar,
        // knownMessageIds sonradan güncellenince odak/görünürlük uzlaşması çalışır.
        subscribeMessagesFor(id)
        const rows = await loadDmMessages(id)
        if (!alive) return
        knownMessageIds = rows.map((row) => row.id)
        setDmId(id)
        setMessages(rows)
        setLoadingDm(false)
        if (rows.length > 0) {
          void loadDmReactions(rows.map((row) => row.id))
            .then((raw) => {
              if (!alive) return
              setDmReactions(buildReactionsByMessage(raw))
            })
            .catch(() => undefined)
        }
      })
      .catch((cause) => {
        if (!alive) return
        setLoadingDm(false)
        setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorOpen')) })
      })
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', handleReconcileVisible)
      window.removeEventListener('focus', handleReconcileVisible)
      unsubscribe?.()
      unsubscribeReactions()
      unsubscribeBroadcast?.()
      reactionBus?.dispose()
      if (dmReactionBusRef.current && dmReactionBusRef.current === reactionBus) {
        dmReactionBusRef.current = null
      }
    }
  }, [active, activeGroup, user, t])

  // Grup üyeleri/adı değişince (veya gruptan çıkarılınca) güncel grubu yeniden yükle.
  const activeGroupId = activeGroup?.id ?? null
  useEffect(() => {
    if (!activeGroupId || !user) return
    return subscribeGroupDm(activeGroupId, () => {
      void loadGroupDm(activeGroupId)
        .then((fresh) => {
          if (!fresh) {
            setActiveGroup(null)
            setActive(null)
            setDmId(null)
            setMessages([])
            setGroupPanelOpen(false)
            setMobileView('list')
            setGroups((current) => current.filter((group) => group.id !== activeGroupId))
            setNotice({ kind: 'ok', text: t('groupDm.noticeYouRemoved') })
            void refresh().catch(() => undefined)
            return
          }
          setActiveGroup((current) => (current?.id === fresh.id ? fresh : current))
          setGroups((current) =>
            current.map((group) => (group.id === fresh.id ? fresh : group)),
          )
        })
        .catch(() => undefined)
    })
  }, [activeGroupId, user, refresh, t])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function run(action: () => Promise<void>, success: string) {
    if (!user) return
    setBusy(true)
    setNotice(null)
    try {
      await action()
      await refresh()
      setNotice({ kind: 'ok', text: success })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('errors.generic')) })
    } finally {
      setBusy(false)
    }
  }

  function clearLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  async function toggleDmReaction(messageId: string, emoji: string) {
    if (!user) return
    const key = `${messageId}|u:${emoji}`
    if (dmReactionBusyKeys.has(key)) return
    const mine = (dmReactions[messageId] ?? []).some(
      (group) => group.emoji === emoji && group.userIds.includes(user.id),
    )
    const selection = { kind: 'unicode' as const, emoji }
    setDmReactionBusyKeys((prev) => new Set(prev).add(key))
    setDmReactions((prev) => applyReactionToggle(prev, messageId, user.id, selection, !mine))
    try {
      await setDmReaction(messageId, user.id, emoji, !mine)
      void dmReactionBusRef.current?.signal({
        messageKeyId: messageId,
        user_id: user.id,
        active: !mine,
      })
    } catch (cause) {
      setDmReactions((prev) => applyReactionToggle(prev, messageId, user.id, selection, mine))
      setNotice({ kind: 'error', text: errorMessage(cause, t('reactions.saveFailed')) })
    } finally {
      setDmReactionBusyKeys((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }
  }

  function openDmReactionPicker(messageId: string, event: { currentTarget: HTMLElement }) {
    // Mobilde klavye açıkken tepki seçicisi açılmasın: önce odağı bırak, klavye kapansın.
    ;(document.activeElement as HTMLElement | null)?.blur()
    const rect = event.currentTarget.getBoundingClientRect()
    setReactionPicker({
      messageId,
      anchor: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width },
    })
  }

  function startEdit(message: DmMessage) {
    setEditingId(message.id)
    setEditDraft(message.content)
  }

  async function handleSaveEdit(messageId: string) {
    if (!user || editBusy) return
    const clean = editDraft.trim()
    if (!clean) return
    setEditBusy(true)
    try {
      const updated = await updateDmMessage(messageId, user.id, clean)
      setMessages((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      setEditingId(null)
      setEditDraft('')
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('errors.generic')) })
    } finally {
      setEditBusy(false)
    }
  }

  function openDeleteFor(message: DmMessage) {
    const own = message.author_id === user?.id
    const author =
      activeGroup?.members.find((member) => member.id === message.author_id) ?? active
    setDeleteTarget({
      id: message.id,
      content: message.content,
      created_at: message.created_at,
      authorName: own
        ? (profile?.display_name ?? t('dm.you'))
        : (author?.display_name ?? t('common.member')),
      authorAvatar: own ? (profile?.avatar_url ?? null) : (author?.avatar_url ?? null),
      authorStatus: own
        ? (ownStatus ?? profile?.status ?? 'online')
        : (author?.status ?? 'online'),
    })
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !user || deleteBusy) return
    setDeleteBusy(true)
    try {
      await deleteDmMessage(deleteTarget.id, user.id)
      setMessages((current) => current.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('errors.generic')) })
    } finally {
      setDeleteBusy(false)
    }
  }

  async function handleSend() {
    if (!dmId || !user || !draft.trim() || busy) return
    setBusy(true)
    try {
      const message = await sendDmMessage(dmId, user.id, draft)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
      const mentionCandidates = active ? [active] : (activeGroup?.members ?? [])
      if (mentionCandidates.length > 0) {
        void dispatchMentionNotifications({
          actorId: user.id,
          content: message.content,
          kind: 'dm_mention',
          candidates: mentionCandidates,
          dmChannelId: dmId,
          messageId: message.id,
        })
      }
      setDraft('')
      setPickerOpen(false)
      stopTyping()
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorSend')) })
    } finally {
      setBusy(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  function selectServer(serverId: string) {
    if (user) localStorage.setItem(`vyrara.server.${user.id}`, serverId)
    navigate('/app', { replace: true })
  }

  function closeChat() {
    setActive(null)
    setActiveGroup(null)
    setGroupPanelOpen(false)
    setDmId(null)
    setMessages([])
    setDmReactions({})
    setReactionPicker(null)
    setMobileView('list')
  }

  async function handleCreateServer(name: string) {
    await createServer(name, user?.id ?? null)
    invalidateWorkspace(user?.id ?? null)
    await loadServers()
  }

  async function handleImportedServer(
    result: Awaited<ReturnType<typeof importServerTemplate>>,
  ) {
    void result
    invalidateWorkspace(user?.id ?? null)
    await loadServers()
  }

  const friendIds = new Set(friends.map((f) => f.id))
  const allContacts: FriendView[] = (() => {
    const map = new Map<string, FriendView>()
    for (const f of friends) map.set(f.id, f)
    for (const p of dmPeers) {
      if (!map.has(p.id)) map.set(p.id, p)
    }
    return Array.from(map.values())
  })()

  const filtered = allContacts.filter(
    (friend) =>
      friend.display_name.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')) ||
      friend.username.includes(query.toLowerCase()),
  )

  const handleAutoStatus = useCallback(
    (status: MemberStatus) => {
      setOwnStatus(status)
      void refreshProfile()
    },
    [refreshProfile],
  )

  async function handleReorderServers(orderedIds: string[]) {
    if (!user) return
    const byId = new Map(servers.map((server) => [server.id, server]))
    const ordered = orderedIds.flatMap((id) => {
      const server = byId.get(id)
      return server ? [server] : []
    })
    setServers([...ordered, ...servers.filter((server) => !orderedIds.includes(server.id))])
    try {
      await reorderServers(orderedIds, user.id)
    } catch {
      void loadServers()
    }
  }

  const railProps = {
    servers,
    activeServerId: null,
    onSelect: selectServer,
    onAdd: () => setCreateOpen(true),
    onHome: closeChat,
    homeActive: true,
    onExplore: () => navigate('/explore'),
    onReorderServers: (ids: string[]) => void handleReorderServers(ids),
  }

  useAutoPresence(user?.id, profile?.status, handleAutoStatus)

  const { typingNames, notifyTyping, stopTyping } = useTypingIndicator(
    dmId ? `dm:${dmId}` : null,
    user?.id,
    profile?.display_name ?? profile?.username ?? t('common.member'),
  )

  async function handleStatusChange(status: MemberStatus) {
    if (!user) return
    setManualStatusPreference(status)
    const { error } = await supabase.from('profiles').update({ status }).eq('id', user.id)
    if (error) {
      setNotice({ kind: 'error', text: errorMessage(error, t('errors.generic')) })
      return
    }
    await refreshProfile()
  }

  function groupErrorText(cause: unknown): string {
    return t(`groupDm.err.${groupDmErrorCode(cause)}` as TranslationKey)
  }

  function syncGroup(fresh: GroupDm) {
    setActiveGroup((current) => (current?.id === fresh.id ? fresh : current))
    setGroups((current) => {
      const exists = current.some((group) => group.id === fresh.id)
      return exists
        ? current.map((group) => (group.id === fresh.id ? fresh : group))
        : [fresh, ...current]
    })
  }

  async function reloadActiveGroup(): Promise<GroupDm | null> {
    if (!activeGroup) return null
    const fresh = await loadGroupDm(activeGroup.id)
    if (fresh) syncGroup(fresh)
    return fresh
  }

  function closeActiveGroupChat() {
    setActiveGroup(null)
    setActive(null)
    setDmId(null)
    setMessages([])
    setGroupPanelOpen(false)
    setMobileView('list')
  }

  async function handleCreateGroup(name: string, memberIds: string[]): Promise<boolean> {
    setGroupBusy(true)
    try {
      const channelId = await createGroupDm(name, memberIds)
      const fresh = await loadGroupDm(channelId)
      await refresh()
      setNotice({ kind: 'ok', text: t('groupDm.noticeCreated') })
      if (fresh) {
        setActive(null)
        setActiveGroup(fresh)
        setDmId(null)
        setMobileView('chat')
      }
      return true
    } catch (cause) {
      setNotice({ kind: 'error', text: groupErrorText(cause) })
      return false
    } finally {
      setGroupBusy(false)
    }
  }

  async function runGroupAction(action: () => Promise<void>, noticeKey: TranslationKey) {
    setGroupBusy(true)
    try {
      await action()
      await reloadActiveGroup().catch(() => null)
      setNotice({ kind: 'ok', text: t(noticeKey) })
    } catch (cause) {
      setNotice({ kind: 'error', text: groupErrorText(cause) })
    } finally {
      setGroupBusy(false)
    }
  }

  async function handleRenameGroup(name: string) {
    if (!activeGroup) return
    await runGroupAction(
      () => renameGroupDm(activeGroup.id, name),
      'groupDm.noticeRenamed',
    )
  }

  async function handleAddGroupMember(userId: string) {
    if (!activeGroup) return
    await runGroupAction(
      () => addGroupMember(activeGroup.id, userId),
      'groupDm.noticeAdded',
    )
  }

  async function handleRemoveGroupMember(userId: string) {
    if (!activeGroup) return
    await runGroupAction(
      () => removeGroupMember(activeGroup.id, userId),
      'groupDm.noticeRemoved',
    )
  }

  async function handleLeaveGroup() {
    if (!activeGroup) return
    const channelId = activeGroup.id
    setGroupBusy(true)
    try {
      await leaveGroupDm(channelId)
      closeActiveGroupChat()
      setGroups((current) => current.filter((group) => group.id !== channelId))
      setNotice({ kind: 'ok', text: t('groupDm.noticeLeft') })
      void refresh().catch(() => undefined)
    } catch (cause) {
      setNotice({ kind: 'error', text: groupErrorText(cause) })
    } finally {
      setGroupBusy(false)
    }
  }

  async function handleDeleteGroup() {
    if (!activeGroup) return
    const channelId = activeGroup.id
    setGroupBusy(true)
    try {
      await deleteGroupDm(channelId)
      closeActiveGroupChat()
      setGroups((current) => current.filter((group) => group.id !== channelId))
      setNotice({ kind: 'ok', text: t('groupDm.noticeDeleted') })
      void refresh().catch(() => undefined)
    } catch (cause) {
      setNotice({ kind: 'error', text: groupErrorText(cause) })
    } finally {
      setGroupBusy(false)
    }
  }

  async function handleJoinedServer(serverId: string) {
    if (!user) return
    invalidateWorkspace(user.id)
    localStorage.setItem(`vyrara.server.${user.id}`, serverId)
    navigate('/app')
  }

  const mentionMatch = draft.match(/(?:^|\s)@([a-z0-9_]*)$/i)
  const mentionQuery = mentionMatch ? mentionMatch[1] : null
  const emojiMatch = !mentionQuery ? draft.match(/(?:^|\s):([a-z0-9_çğıöşü]{1,24})$/i) : null
  const emojiQuery = emojiMatch ? emojiMatch[1] : null
  const dmMentionCandidates = active ? [active] : []

  function insertMention(handle: string) {
    setDraft((current) => current.replace(/(^|\s)@[a-z0-9_]*$/i, `$1@${handle} `))
  }

  function insertEmojiShortcode(entry: EmojiEntry) {
    setDraft((current) =>
      current.replace(/(^|\s):[a-z0-9_çğıöşü]{1,24}$/i, `$1${entry.emoji} `),
    )
  }

  async function handleSendDirect(content: string) {
    if (!dmId || !user || !content.trim() || busy) return
    setBusy(true)
    try {
      const message = await sendDmMessage(dmId, user.id, content)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('dm.errorSend')) })
    } finally {
      setBusy(false)
    }
  }

  async function handleUploadFile(file: File | null | undefined) {
    if (!file || !dmId || !user || uploading) return
    setUploading(true)
    try {
      const uploaded = await uploadChatAttachment(user.id, file)
      await handleSendDirect(formatAttachmentMessage(uploaded))
    } catch (cause) {
      if (cause instanceof FileTooLargeError) {
        setFileLimitInfo({ fileName: cause.fileName, fileSize: cause.fileSize })
      } else {
        setNotice({ kind: 'error', text: errorMessage(cause, t('common.uploadFailed')) })
      }
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  return (
    <div className="dm-page" data-view={mobileView} {...swipeHandlers}>
      <ServerRail {...railProps} />

      <aside className="dm-list-panel">
        <header className="dm-list-panel__head">
          <div className="dm-list-panel__title">
            <BrandMark size={22} />
            <strong>{t('dm.title')}</strong>
          </div>
          <button
            className={`dm-add-friend ${addOpen ? 'is-active' : ''}`}
            type="button"
            aria-expanded={addOpen}
            onClick={() => setAddOpen((open) => !open)}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            {t('friends.add')}
          </button>
        </header>

        {addOpen && (
          <form
            className="dm-inline-form auth-form"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault()
              void run(async () => {
                if (!user) return
                await sendFriendRequest(user.id, username)
                setUsername('')
                setAddOpen(false)
              }, t('friends.sendRequest'))
            }}
          >
            <label className="field">
              <span className="field__label">{t('auth.username')}</span>
              <span className="field__control field__control--prefix">
                <span className="field__prefix">@</span>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value.toLowerCase())}
                  placeholder={t('dm.usernamePlaceholder')}
                  maxLength={20}
                  autoFocus
                  required
                />
              </span>
            </label>
            <button className="btn btn--primary" type="submit" disabled={busy || !username.trim()}>
              <i className="fa-solid fa-paper-plane" aria-hidden="true" />{' '}
              {t('friends.sendRequest')}
            </button>
          </form>
        )}

        {notice && (
          <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
            <span>{notice.text}</span>
          </div>
        )}

        <label className="dm-search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`${t('shell.memberSearch')}...`}
            aria-label={t('shell.memberSearch')}
          />
        </label>

        <div className="dm-filter-tabs" role="tablist" aria-label={t('dm.filterFriends')}>
          <button
            type="button"
            role="tab"
            aria-selected={listFilter === 'all'}
            className={`dm-filter-tab ${listFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setListFilter('all')}
          >
            {t('dm.filterAll')} <span>{allContacts.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={listFilter === 'online'}
            className={`dm-filter-tab ${listFilter === 'online' ? 'is-active' : ''}`}
            onClick={() => setListFilter('online')}
          >
            {t('common.online')} <span>{allContacts.filter((f) => f.status !== 'invisible').length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={listFilter === 'requests'}
            className={`dm-filter-tab ${listFilter === 'requests' ? 'is-active' : ''}`}
            onClick={() => setListFilter('requests')}
          >
            {t('dm.filterRequests')}{' '}
            {requests.length + outgoingRequests.length > 0 && (
              <span className={requests.length > 0 ? 'is-alert' : ''}>
                {requests.length + outgoingRequests.length}
              </span>
            )}
          </button>
        </div>

        <div className="dm-page__list">
          {loadingFriends ? (
            <FriendListSkeleton />
          ) : listFilter !== 'requests' && (
            <>
              {listFilter === 'all' && (
                <>
                  <h3 className="dm-list__section-title dm-list__section-title--row">
                    <span>
                      {t('groupDm.sectionTitle')}{' '}
                      <span className="dm-list__count">{groups.length}</span>
                    </span>
                    <button
                      type="button"
                      className="icon-button"
                      title={t('groupDm.newGroup')}
                      aria-label={t('groupDm.newGroup')}
                      onClick={() => setGroupCreateOpen(true)}
                    >
                      <i className="fa-solid fa-plus" aria-hidden="true" />
                    </button>
                  </h3>
                  {groups.length === 0 && (
                    <p className="settings-footnote">{t('groupDm.noGroups')}</p>
                  )}
                  {groups.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      className={`dm-list__item ${activeGroup?.id === group.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveGroup(group)
                        setActive(null)
                        setDmId(null)
                        setGroupPanelOpen(false)
                        setMobileView('chat')
                      }}
                    >
                      <span className="dm-list__group-icon" aria-hidden="true">
                        <i className="fa-solid fa-users" />
                      </span>
                      <span className="dm-list__names">
                        <strong>{group.name}</strong>
                        <small>
                          {t('groupDm.memberCount').replace(
                            '{n}',
                            String(group.members.length),
                          )}
                        </small>
                      </span>
                    </button>
                  ))}
                </>
              )}
              <h3 className="dm-list__section-title">
                {listFilter === 'online' ? t('dm.onlineFriends') : t('friends.title')}{' '}
                <span className="dm-list__count">
                  {listFilter === 'online'
                    ? filtered.filter((f) => f.status !== 'invisible').length
                    : filtered.length}
                </span>
              </h3>
              {(listFilter === 'online'
                ? filtered.filter((f) => f.status !== 'invisible')
                : filtered
              ).map((friend) => (
                <button
                  key={friend.id}
                  className={`dm-list__item ${active?.id === friend.id ? 'is-active' : ''}`}
                  type="button"
                  onClick={() => {
                    setActive(friend)
                    setActiveGroup(null)
                    setGroupPanelOpen(false)
                    setDmId(null)
                    setMobileView('chat')
                  }}
                >
                  <Avatar
                    className={`dm-list__avatar status-${friend.status}`}
                    src={friend.avatar_url}
                    name={friend.display_name}
                    status={friend.status}
                    showStatus
                    size={36}
                  />
                  <span className="dm-list__names">
                    <strong>{friend.display_name}</strong>
                    <small>@{friend.username}</small>
                  </span>
                </button>
              ))}
              {(listFilter === 'online'
                ? filtered.filter((f) => f.status !== 'invisible')
                : filtered
              ).length === 0 && <p className="settings-footnote">{t('friends.noFriends')}</p>}
            </>
          )}

          {(listFilter === 'requests' || requests.length > 0) && (
            <>
              <h3 className="dm-list__section-title dm-list__section-title--spaced">
                {t('dm.incomingRequests')} <span className="dm-list__count">{requests.length}</span>
              </h3>
              {requests.length === 0 && listFilter === 'requests' && (
                <p className="settings-footnote">{t('friends.noRequests')}</p>
              )}
              {requests.map((request) => (
                <div key={request.id} className="dm-list__item dm-list__item--static">
                  <Avatar
                    className={`dm-list__avatar status-${request.memberStatus}`}
                    src={request.avatar_url}
                    name={request.display_name}
                    status={request.memberStatus}
                    showStatus
                    size={36}
                  />
                  <span className="dm-list__names">
                    <strong>{request.display_name}</strong>
                    <small>@{request.username}</small>
                  </span>
                  <button
                    className="icon-button"
                    type="button"
                    title={t('friends.accept')}
                    aria-label={`${request.display_name} ${t('friends.accept')}`}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, true),
                        t('friends.accept'),
                      )
                    }
                  >
                    <i className="fa-solid fa-check" aria-hidden="true" />
                  </button>
                  <button
                    className="icon-button icon-button--danger"
                    type="button"
                    title={t('friends.reject')}
                    aria-label={`${request.display_name} ${t('friends.reject')}`}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, false),
                        t('friends.reject'),
                      )
                    }
                  >
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </>
          )}

          {(listFilter === 'requests' || outgoingRequests.length > 0) && (
            <>
              <h3 className="dm-list__section-title dm-list__section-title--spaced">
                {t('dm.outgoingRequests')} <span className="dm-list__count">{outgoingRequests.length}</span>
              </h3>
              {outgoingRequests.length === 0 && listFilter === 'requests' && (
                <p className="settings-footnote">{t('dm.noOutgoing')}</p>
              )}
              {outgoingRequests.map((request) => (
                <div key={request.id} className="dm-list__item dm-list__item--static">
                  <Avatar
                    className={`dm-list__avatar status-${request.memberStatus}`}
                    src={request.avatar_url}
                    name={request.display_name}
                    status={request.memberStatus}
                    showStatus
                    size={36}
                  />
                  <span className="dm-list__names">
                    <strong>{request.display_name}</strong>
                    <small>@{request.username} · {t('dm.pendingLabel')}</small>
                  </span>
                  <button
                    className="icon-button icon-button--danger"
                    type="button"
                    title={t('dm.withdrawRequest')}
                    aria-label={t('dm.withdrawNamedAria').replace('{name}', request.display_name)}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => cancelFriendRequest(request.id, user!.id),
                        t('dm.requestWithdrawn'),
                      )
                    }
                  >
                    <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      </aside>

      <UserPanel
        onOpenProfile={() => setProfileOpen(true)}
        onOpenFriends={() => setAddOpen((open) => !open)}
        onOpenSettings={() => setSettingsOpen(true)}
        onChangeStatus={(status) => void handleStatusChange(status)}
        dmActive
      />

      <section className="dm-chat">
        <header className="chat-pane__head">
          <button
            className="icon-button chat-pane__mobile-trigger"
            type="button"
            aria-label={t('dm.backToFriends')}
            onClick={() => setMobileView('list')}
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </button>
          {activeGroup ? (
            <div className="dm-chat__profile-trigger">
              <span className="dm-list__avatar" aria-hidden="true">
                <i className="fa-solid fa-users" />
              </span>
              <strong>{activeGroup.name}</strong>
              <small>
                {t('groupDm.memberCount').replace('{n}', String(activeGroup.members.length))}
              </small>
            </div>
          ) : active ? (
            <button
              type="button"
              className="dm-chat__profile-trigger"
              onClick={() => setProfileTarget(active)}
              title={t('dm.viewProfile')}
            >
              <Avatar
                className={`dm-chat__avatar status-${active.status}`}
                src={active.avatar_url}
                name={active.display_name}
                status={active.status}
                showStatus
                size={28}
              />
              <strong>{active.display_name}</strong>
              <small>@{active.username}</small>
            </button>
          ) : (
            <>
              <i className="fa-regular fa-message" aria-hidden="true" />
              <strong>{t('dm.title')}</strong>
            </>
          )}
          <span className="chat-pane__head-right">
            <NotificationBell />
            {activeGroup && (
              <button
                type="button"
                className="icon-button"
                title={t('groupDm.openMembers')}
                aria-label={t('groupDm.openMembers')}
                aria-pressed={groupPanelOpen}
                onClick={() => setGroupPanelOpen((open) => !open)}
              >
                <i className="fa-solid fa-users" aria-hidden="true" />
              </button>
            )}
            {active && dmId && (
              <button
                className="icon-button icon-button--danger"
                type="button"
                title={t('dm.deleteConversation')}
                aria-label={t('dm.deleteConversation')}
                disabled={busy}
                onClick={() => setDeleteDmTarget(active)}
              >
                <i className="fa-solid fa-trash-can" aria-hidden="true" />
              </button>
            )}
            {active && friendIds.has(active.id) && (
              <button
                className="icon-button icon-button--danger"
                type="button"
                title={t('friends.remove')}
                aria-label={t('friends.remove')}
                disabled={busy}
                onClick={() =>
                  void run(
                    () => removeFriend(user!.id, active.id),
                    t('dm.removedFriendNotice'),
                  )
                }
              >
                <i className="fa-solid fa-user-xmark" aria-hidden="true" />
              </button>
            )}
          </span>
        </header>

        <div className="chat-pane__body dm-chat__messages">
          {!active && !activeGroup ? (
            <div className="dm-chat__empty">
              <BrandMark size={56} />
              <h2>{t('dm.title')}</h2>
              <p>{t('dm.empty')}</p>
              <div className="dm-chat__empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setAddOpen(true)}
                >
                  <i className="fa-solid fa-user-plus" aria-hidden="true" /> {t('friends.add')}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setCreateOpen(true)}
                >
                  <i className="fa-solid fa-compass" aria-hidden="true" /> {t('dm.createOrJoinServer')}
                </button>
              </div>
            </div>
          ) : loadingDm ? (
            <MessageListSkeleton />
          ) : (
            <>
              {messages.length === 0 && dmId && (
                <div className="dm-chat__empty dm-chat__empty--small">
                  <i className="fa-regular fa-comments" aria-hidden="true" />
                  <span>{activeGroup ? t('groupDm.noMessages') : t('dm.empty')}</span>
                </div>
              )}
              {messages.map((message, index) => {
                const previous = messages[index - 1]
                const grouped = previous?.author_id === message.author_id
                const own = message.author_id === user?.id
                const authorMember = activeGroup
                  ? activeGroup.members.find((member) => member.id === message.author_id)
                  : undefined
                const peerView: FriendView | null = own ? null : (authorMember ?? active)
                const authorStatus = own
                  ? (ownStatus ?? profile?.status ?? 'online')
                  : (peerView?.status ?? 'online')
                const isEditing = editingId === message.id
                const isMentioned = Boolean(
                  profile?.username &&
                  extractMentionUsernames(message.content).includes(profile.username.toLowerCase()),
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
                    <button
                      type="button"
                      className="message__avatar-trigger"
                      aria-label={t('common.openProfileOf').replace(
                        '{name}',
                        own
                          ? (profile?.display_name ?? t('dm.you'))
                          : (peerView?.display_name ?? t('common.member')),
                      )}
                      onClick={() => {
                        const target = own ? profile : peerView
                        if (target) setProfileTarget(target)
                      }}
                    >
                      <Avatar
                        className={`message__avatar status-${authorStatus}`}
                        src={own ? profile?.avatar_url : (peerView?.avatar_url ?? null)}
                        name={
                          own
                            ? (profile?.display_name ?? user?.email ?? 'S')
                            : (peerView?.display_name ?? t('common.member'))
                        }
                        status={authorStatus}
                        showStatus
                        size={40}
                      />
                    </button>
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
                          <button
                            type="button"
                            className="message__author-btn"
                            onClick={() => {
                              const target = own ? profile : peerView
                              if (target) setProfileTarget(target)
                            }}
                          >
                            {own ? t('dm.you') : (peerView?.display_name ?? t('common.member'))}
                          </button>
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
                          {message.undecryptable ? (
                            <span className="decrypt-placeholder">
                              <i className="fa-solid fa-lock" aria-hidden="true" />{' '}
                              {t('dm.undecryptable')}
                            </span>
                          ) : (
                            <MessageContent
                              content={message.content}
                              mediaMeta={{
                                authorName: own
                                  ? (profile?.display_name ?? user?.email ?? 'Sen')
                                  : (peerView?.display_name ?? t('common.member')),
                                authorUsername: own
                                  ? (profile?.username ?? null)
                                  : (peerView?.username ?? null),
                                authorAvatar: own
                                  ? (profile?.avatar_url ?? null)
                                  : (peerView?.avatar_url ?? null),
                                createdAt: message.created_at,
                                onAuthorClick: own
                                  ? profile
                                    ? () => setProfileTarget(profile)
                                    : undefined
                                  : peerView
                                    ? () => setProfileTarget(peerView)
                                    : undefined,
                              }}
                            onGoToServer={(serverId) =>
                              navigate(`/app?server=${encodeURIComponent(serverId)}`)
                            }
                              onServerJoined={() => {
                                invalidateWorkspace(user?.id ?? null)
                                void loadServers()
                              }}
                            />
                          )}
                          <ReactionPills
                            groups={dmReactions[message.id] ?? []}
                            currentUserId={user?.id ?? null}
                            resolveCustomEmoji={() => null}
                            resolveUserName={(userId) =>
                              userId === user?.id
                                ? t('dm.you')
                                : (activeGroup?.members.find((member) => member.id === userId)
                                    ?.display_name ??
                                  (active && userId === active.id
                                    ? active.display_name
                                    : t('common.member')))
                            }
                            onToggle={(selection) => {
                              if (selection.kind === 'unicode')
                                void toggleDmReaction(message.id, selection.emoji)
                            }}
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
                          onQuickToggle={(emoji) => void toggleDmReaction(message.id, emoji)}
                          onOpenPicker={(event) => openDmReactionPicker(message.id, event)}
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
                                authorName: peerView?.display_name ?? t('common.member'),
                                authorAvatar: peerView?.avatar_url ?? null,
                                content: message.content,
                                createdAt: message.created_at,
                                dmChannelId: dmId,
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
              })}
              <div ref={endRef} />
            </>
          )}
        </div>

        {(active || activeGroup) && (
          <>
            <TypingIndicator names={typingNames} />
            <div className="composer">
              <EmojiAutocomplete
                query={emojiQuery}
                onSelect={insertEmojiShortcode}
                onClose={() =>
                  setDraft((current) => current.replace(/:[a-z0-9_çğıöşü]{1,24}$/i, ''))
                }
              />
              <MentionPicker
              query={mentionQuery}
              candidates={dmMentionCandidates}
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
              disabled={!dmId}
              uploading={uploading}
              onPickImage={() => imageInputRef.current?.click()}
              onPickFile={() => fileInputRef.current?.click()}
            />
            <button
              className={`composer__emoji ${pickerOpen ? 'is-active' : ''}`}
              type="button"
              data-picker-trigger="emoji"
              title={t('dm.emoji')}
              aria-label={t('dm.emoji')}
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
              disabled={!dmId}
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
              placeholder={`${t('dm.placeholder')}...`}
              aria-label={t('dm.messageLabel')}
              disabled={!dmId}
              maxLength={4000}
            />
            <button
              className="composer__send"
              type="button"
              title={t('chat.send')}
              aria-label={t('chat.send')}
              disabled={!dmId || !draft.trim() || busy}
              onClick={() => void handleSend()}
            >
              <i className="fa-solid fa-paper-plane" aria-hidden="true" />
            </button>
            {pickerOpen && (
              <EmojiPicker
                anchorRect={composerPickerAnchor}
                sticky
                onSelect={(emoji) => {
                  setDraft((current) => current + emoji)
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
          </>
        )}
      </section>

      <CreateServerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateServer}
        onJoined={handleJoinedServer}
        onImported={handleImportedServer}
      />

      {reactionPicker && (
        <EmojiPicker
          anchorRect={reactionPicker.anchor}
          onSelectUnicode={(emoji) => {
            void toggleDmReaction(reactionPicker.messageId, emoji)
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
        onQuickReact={(target, emoji) => void toggleDmReaction(target.id, emoji)}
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
          const reportAuthor =
            activeGroup?.members.find((member) => member.id === msg.author_id) ?? active
          setReportTarget({
            messageId: msg.id,
            authorId: msg.author_id,
            authorName: reportAuthor?.display_name ?? t('common.member'),
            authorAvatar: reportAuthor?.avatar_url ?? null,
            content: msg.content,
            createdAt: msg.created_at,
            dmChannelId: dmId,
          })
        }}
      />

      <ReportMessageModal
        target={reportTarget}
        reporterId={user?.id ?? null}
        onClose={() => setReportTarget(null)}
      />

      <CreateGroupDmModal
        open={groupCreateOpen}
        friends={friends}
        busy={groupBusy}
        onClose={() => setGroupCreateOpen(false)}
        onCreate={handleCreateGroup}
      />

      {groupPanelOpen && activeGroup && (
        <GroupMembersPanel
          group={activeGroup}
          currentUserId={user?.id ?? null}
          candidates={friends.filter(
            (friend) => !activeGroup.members.some((member) => member.id === friend.id),
          )}
          busy={groupBusy}
          onClose={() => setGroupPanelOpen(false)}
          onRename={handleRenameGroup}
          onAdd={handleAddGroupMember}
          onRemove={handleRemoveGroupMember}
          onLeave={handleLeaveGroup}
          onDelete={handleDeleteGroup}
        />
      )}

      <DeleteMessageModal
        target={deleteTarget}
        busy={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <UserProfileModal
        open={profileTarget !== null}
        onClose={() => setProfileTarget(null)}
        member={profileTarget}
        onMessage={(member) => {
          const found = allContacts.find((f) => f.id === member.id)
          if (found) {
            setActive(found)
            setActiveGroup(null)
            setGroupPanelOpen(false)
          }
        }}
        onEditSelf={() => {
          setProfileTarget(null)
          setProfileOpen(true)
        }}
      />
      <DeleteDmModal
        target={deleteDmTarget}
        messageCount={messages.length}
        busy={deleteDmBusy}
        onCancel={() => setDeleteDmTarget(null)}
        onConfirm={() => {
          if (!dmId || !deleteDmTarget) return
          setDeleteDmBusy(true)
          void deleteDmConversation(dmId)
            .then(async () => {
              setDeleteDmTarget(null)
              setMessages([])
              setDmId(null)
              setActive(null)
              setMobileView('list')
              setNotice({ kind: 'ok', text: t('dm.deletedNotice') })
              await refresh()
            })
            .catch((cause) => {
              setNotice({ kind: 'error', text: errorMessage(cause, t('dm.deleteFailed')) })
            })
            .finally(() => setDeleteDmBusy(false))
        }}
      />
      <RulesConsentModal />
      <PermissionOnboardingModal />
      <UpdateNotesModal />
      <FileLimitModal info={fileLimitInfo} onClose={() => setFileLimitInfo(null)} />
    </div>
  )
}
