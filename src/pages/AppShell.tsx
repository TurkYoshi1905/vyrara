import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChannelSidebar } from '@/components/app/ChannelSidebar'
import { ChatPanel } from '@/components/app/ChatPanel'
import { CreateChannelModal } from '@/components/app/CreateChannelModal'
import { CreateServerModal } from '@/components/app/CreateServerModal'
import { DeleteServerModal } from '@/components/app/DeleteServerModal'
import { LeaveServerModal } from '@/components/app/LeaveServerModal'
import { UpdateNotesModal } from '@/components/app/UpdateNotesModal'
import { DmModal } from '@/components/app/DmModal'
import { FriendsModal } from '@/components/app/FriendsModal'
import { MemberList } from '@/components/app/MemberList'
import { MobileNav } from '@/components/app/MobileNav'
import { PermissionOnboardingModal } from '@/components/app/PermissionOnboardingModal'
import { ProfileModal } from '@/components/app/ProfileModal'
import { RulesConsentModal } from '@/components/app/RulesConsentModal'
import { ServerRail } from '@/components/app/ServerRail'
import { ServerSettingsModal } from '@/components/app/ServerSettingsModal'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { UserPanel } from '@/components/app/UserPanel'
import { UserProfileModal } from '@/components/app/UserProfileModal'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { useSwipeNavigation } from '@/hooks/useSwipeNavigation'
import { setManualStatusPreference, useAutoPresence } from '@/hooks/useAutoPresence'
import { errorMessage } from '@/lib/error-message'
import { collectUserPermissions, hasServerPermission, reorderChannels } from '@/lib/server-settings'
import { ServerInviteModal } from '@/components/app/ServerInviteModal'
import { loadEffectivePresence } from '@/lib/presence'
import { primaryRoleByUser } from '@/lib/roles'
import { createServer, importServerTemplate, invalidateWorkspace, loadWorkspace, reorderServers } from '@/lib/workspace'
import { supabase } from '@/lib/supabase'
import {
  clampChannelsWidth,
  readChannelsWidth,
  writeChannelsWidth,
} from '@/lib/preferences'
import type { FriendView } from '@/lib/social'
import type { MemberStatus, Workspace, WorkspaceMember } from '@/types/workspace'
import '@/styles/workspace.css'
import '@/styles/overlay.css'

type Drawer = 'servers' | 'channels' | 'members' | null

function serverKey(userId: string) {
  return `vyrara.server.${userId}`
}
function channelKey(userId: string, serverId: string) {
  return `vyrara.channel.${userId}.${serverId}`
}

export function AppShell() {
  const { user, profile, configured, refreshProfile } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [workspace, setWorkspace] = useState<Workspace>({
    servers: [],
    channels: [],
    members: [],
    serverMemberIds: {},
    memberJoinedAt: {},
    categories: [],
    roles: [],
    memberRoles: [],
    myRoles: {},
  })
  const workspaceMembersRef = useRef<Workspace['members']>([])
  useEffect(() => {
    workspaceMembersRef.current = workspace.members
  }, [workspace.members])
  const [activeServerId, setActiveServerId] = useState<string | null>(null)
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null)
  const [drawer, setDrawer] = useState<Drawer>(null)
  const swipeHandlers = useSwipeNavigation({
    onSwipeRight: () => setDrawer('channels'),
    onSwipeLeft: () => setDrawer('members'),
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createChannelOpen, setCreateChannelOpen] = useState(false)
  const [presetCategoryId, setPresetCategoryId] = useState<string | null>(null)
  const [deleteServerOpen, setDeleteServerOpen] = useState(false)
  const [leaveServerOpen, setLeaveServerOpen] = useState(false)
  const [serverSettingsOpen, setServerSettingsOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [dmFriend, setDmFriend] = useState<FriendView | null>(null)
  const [profileMember, setProfileMember] = useState<WorkspaceMember | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [membersOpen, setMembersOpen] = useState(true)
  const [channelsWidth, setChannelsWidth] = useState<number | null>(() => readChannelsWidth())

  // Pencere kırılımı değişince kaydedilmiş genişliği CSS değişkenine yeniden kıskaca al.
  useEffect(() => {
    if (channelsWidth === null) return
    const apply = () => {
      document.documentElement.style.setProperty(
        '--channels-w',
        `${clampChannelsWidth(channelsWidth, window.innerWidth)}px`,
      )
    }
    apply()
    let rafId: number | null = null
    const handleResize = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        apply()
      })
    }
    window.addEventListener('resize', handleResize, { passive: true })
    return () => {
      window.removeEventListener('resize', handleResize)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [channelsWidth])

  function handleChannelsWidthCommit(width: number | null) {
    writeChannelsWidth(width)
    setChannelsWidth(width)
    if (width !== null) {
      document.documentElement.style.setProperty(
        '--channels-w',
        `${clampChannelsWidth(width, window.innerWidth)}px`,
      )
    }
  }

  useEffect(() => {
    let active = true
    // Derin bağlantı (davet katılımı sonrası ?server=) varsa cache'e güvenme:
    // yeni sunucu eski anlık görüntüde olmayabilir.
    const forceLoad = Boolean(searchParams.get('server') || searchParams.get('channel'))
    void loadWorkspace(user?.id ?? null, forceLoad).then((next) => {
      if (!active) return
      setWorkspace(next)

      if (next.servers.length === 0) {
        navigate('/dm', { replace: true })
        return
      }

      const userId = user?.id ?? ''
      const queryServer = searchParams.get('server')
      const queryChannel = searchParams.get('channel')
      const savedServer = localStorage.getItem(serverKey(userId))
      const serverId =
        next.servers.find((server) => server.id === queryServer)?.id ??
        next.servers.find((server) => server.id === savedServer)?.id ??
        next.servers[0]?.id ??
        null
      const savedChannel = serverId ? localStorage.getItem(channelKey(userId, serverId)) : null
      const serverChannels = next.channels.filter((channel) => channel.server_id === serverId)
      const channelId =
        serverChannels.find((channel) => channel.id === queryChannel)?.id ??
        serverChannels.find((channel) => channel.id === savedChannel)?.id ??
        serverChannels.find((channel) => channel.kind === 'text')?.id ??
        serverChannels[0]?.id ??
        null

      setActiveServerId(serverId)
      setActiveChannelId(channelId)
      if (queryServer || queryChannel) {
        setSearchParams({}, { replace: true })
      }
    })
    return () => {
      active = false
    }
  }, [user?.id, navigate, searchParams, setSearchParams])

  const handleAutoStatus = useCallback(
    (status: MemberStatus, device: 'desktop' | 'mobile') => {
      setWorkspace((current) => ({
        ...current,
        members: current.members.map((member) =>
          member.id === user?.id ? { ...member, status, last_device: device } : member,
        ),
      }))
      void refreshProfile()
    },
    [user?.id, refreshProfile],
  )

  useAutoPresence(user?.id, profile?.status, handleAutoStatus)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Sunucu ikonu/adı ve rol değişiklikleri tüm üyelere canlı yansır.
  useEffect(() => {
    const userId = user?.id
    if (!userId || !configured) return

    const channel = supabase
      .channel(`vyrara-workspace:${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'servers' },
        (payload) => {
          const updated = payload.new as Workspace['servers'][number]
          setWorkspace((current) => ({
            ...current,
            servers: current.servers.map((srv) =>
              srv.id === updated.id ? { ...srv, ...updated } : srv,
            ),
          }))
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'server_roles' },
        () => {
          void loadWorkspace(userId, true).then(setWorkspace)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'server_member_roles' },
        () => {
          void loadWorkspace(userId, true).then(setWorkspace)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'channels' },
        () => {
          void loadWorkspace(userId, true).then(setWorkspace)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'server_members' },
        () => {
          // Katılım/ayrılma: sunucu listesi, üye listesi ve sayaç anında tazelenir.
          void loadWorkspace(userId, true).then(setWorkspace)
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
            banner_url?: string | null
            bio?: string | null
          }
          if (!updated?.id) return
          // profiles.status artık yalnızca MANUEL tercihtir; ham değeri listeye yazmak
          // bayat "çevrimiçi/dnd" hayaletleri geri getirir. Durum canlı oturumdan yeniden hesaplanır.
          setWorkspace((current) => ({
            ...current,
            members: current.members.map((member) =>
              member.id === updated.id
                ? {
                    ...member,
                    display_name: updated.display_name ?? member.display_name,
                    avatar_url:
                      updated.avatar_url !== undefined ? updated.avatar_url : member.avatar_url,
                    banner_url:
                      updated.banner_url !== undefined ? updated.banner_url : member.banner_url,
                    bio: updated.bio !== undefined ? updated.bio : member.bio,
                  }
                : member,
            ),
          }))
          void loadEffectivePresence([updated.id])
            .then((presence) => {
              const effective = presence.get(updated.id!)
              if (!effective) return
              setWorkspace((current) => ({
                ...current,
                members: current.members.map((member) =>
                  member.id === updated.id
                    ? {
                        ...member,
                        status: effective.status,
                        last_device: effective.last_device ?? member.last_device,
                        last_seen_at: effective.last_seen_at ?? member.last_seen_at,
                      }
                    : member,
                ),
              }))
            })
            .catch(() => undefined)
          if (updated.id === userId) {
            void refreshProfile()
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id, configured, refreshProfile])

  // Canlı presence: oturum değişikliklerinde ve periyodik olarak (süre dolumlarını
  // yakalamak için) yalnızca durum alanlarını tazele; tam workspace yenileme yapma.
  useEffect(() => {
    const userId = user?.id
    if (!userId || !configured) return

    let debounceTimer: number | null = null
    let active = true

    async function refreshPresence() {
      if (!active) return
      const ids = workspaceMembersRef.current.map((member) => member.id)
      if (ids.length === 0) return
      try {
        const presence = await loadEffectivePresence(ids)
        if (!active) return
        setWorkspace((current) => ({
          ...current,
          members: current.members.map((member) => {
            const effective = presence.get(member.id)
            return effective
              ? {
                  ...member,
                  status: effective.status,
                  last_device: effective.last_device ?? member.last_device,
                  last_seen_at: effective.last_seen_at ?? member.last_seen_at,
                }
              : member
          }),
        }))
      } catch {
        // Bir sonraki tazeleme deneyecek.
      }
    }

    const channel = supabase
      .channel(`vyrara-presence:${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'presence_sessions' },
        () => {
          if (debounceTimer !== null) window.clearTimeout(debounceTimer)
          debounceTimer = window.setTimeout(() => void refreshPresence(), 1000)
        },
      )
      .subscribe()

    const interval = window.setInterval(() => void refreshPresence(), 30_000)

    // Sekme uyuyup uyanınca süre dolumları interval'a kalmadan anında yakalanır.
    const handleVisible = () => {
      if (document.visibilityState === 'visible') void refreshPresence()
    }
    document.addEventListener('visibilitychange', handleVisible)
    window.addEventListener('focus', handleVisible)

    return () => {
      active = false
      if (debounceTimer !== null) window.clearTimeout(debounceTimer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisible)
      window.removeEventListener('focus', handleVisible)
      void supabase.removeChannel(channel)
    }
  }, [user?.id, configured])

  const activeServer = workspace.servers.find((server) => server.id === activeServerId) ?? null
  // Sohbet yazar renkleri için birincil rol haritası (rol/atama değişince workspace yenilenir).
  const primaryRoles = useMemo(
    () =>
      activeServer
        ? primaryRoleByUser(
            workspace.roles.filter((role) => role.server_id === activeServer.id),
            workspace.memberRoles.filter((row) => row.server_id === activeServer.id),
          )
        : new Map(),
    [activeServer, workspace.roles, workspace.memberRoles],
  )
  // Sağ üye paneli ve sayaç yalnızca aktif sunucunun üyelerinden türetilir.
  const activeMemberIds = useMemo(
    () => (activeServer ? (workspace.serverMemberIds[activeServer.id] ?? []) : []),
    [activeServer, workspace.serverMemberIds],
  )
  const activeMembers = useMemo(
    () => workspace.members.filter((member) => activeMemberIds.includes(member.id)),
    [workspace.members, activeMemberIds],
  )
  const serverChannels = useMemo(
    () => workspace.channels.filter((channel) => channel.server_id === activeServer?.id),
    [workspace.channels, activeServer],
  )
  const serverCategories = useMemo(
    () => workspace.categories.filter((category) => category.server_id === activeServer?.id),
    [workspace.categories, activeServer],
  )
  const activeChannel =
    serverChannels.find((channel) => channel.id === activeChannelId) ??
    serverChannels.find((channel) => channel.kind === 'text') ??
    null
  const canManage = Boolean(
    activeServer &&
    user &&
    (activeServer.owner_id === user.id ||
      workspace.myRoles[activeServer.id] === 'owner' ||
      workspace.myRoles[activeServer.id] === 'admin'),
  )
  const canManageExpressions = hasServerPermission(
    {
      server: activeServer,
      userId: user?.id ?? null,
      baseRole: activeServer ? workspace.myRoles[activeServer.id] : undefined,
      customPermissions:
        activeServer && user
          ? collectUserPermissions(workspace.roles, workspace.memberRoles, activeServer.id, user.id)
          : [],
    },
    'manage_expressions',
  )

  function selectServer(serverId: string) {
    setActiveServerId(serverId)
    if (user) localStorage.setItem(serverKey(user.id), serverId)

    const userId = user?.id ?? ''
    const saved = localStorage.getItem(channelKey(userId, serverId))
    const channels = workspace.channels.filter((channel) => channel.server_id === serverId)
    const channelId =
      channels.find((channel) => channel.id === saved)?.id ??
      channels.find((channel) => channel.kind === 'text')?.id ??
      channels[0]?.id ??
      null
    setActiveChannelId(channelId)
    setDrawer(null)
  }

  function selectChannel(channelId: string) {
    setActiveChannelId(channelId)
    if (user && activeServerId) {
      localStorage.setItem(channelKey(user.id, activeServerId), channelId)
    }
    setDrawer(null)
  }

  async function reloadWorkspace() {
    const next = await loadWorkspace(user?.id ?? null, true)
    setWorkspace(next)
  }

  function openCreateChannel(categoryId: string | null) {
    setPresetCategoryId(categoryId)
    setCreateChannelOpen(true)
  }

  async function handleServerLeft(serverId: string) {
    invalidateWorkspace(user?.id ?? null)
    const next = await loadWorkspace(user?.id ?? null, true)
    setWorkspace(next)
    setProfileMember(null)
    if (next.servers.length === 0) {
      navigate('/dm', { replace: true })
      setToast(t('shell.leftServer'))
      return
    }
    const serverIdNext = next.servers.find((server) => server.id !== serverId)?.id ?? null
    const channels = next.channels.filter((channel) => channel.server_id === serverIdNext)
    setActiveServerId(serverIdNext)
    setActiveChannelId(
      channels.find((channel) => channel.kind === 'text')?.id ?? channels[0]?.id ?? null,
    )
    if (user && serverIdNext) localStorage.setItem(serverKey(user.id), serverIdNext)
    setToast(t('shell.leftServer'))
  }

  async function handleServerDeleted(serverId: string) {
    invalidateWorkspace(user?.id ?? null)
    const next = await loadWorkspace(user?.id ?? null, true)
    setWorkspace(next)
    const serverIdNext = next.servers.find((server) => server.id !== serverId)?.id ?? null
    const channels = next.channels.filter((channel) => channel.server_id === serverIdNext)
    setActiveServerId(serverIdNext)
    setActiveChannelId(
      channels.find((channel) => channel.kind === 'text')?.id ?? channels[0]?.id ?? null,
    )
    if (user && serverIdNext) localStorage.setItem(serverKey(user.id), serverIdNext)
  }

  async function handleCreateServer(name: string) {
    const result = await createServer(name, user?.id ?? null)
    setWorkspace(result.workspace)
    setActiveServerId(result.serverId)
    if (user) localStorage.setItem(serverKey(user.id), result.serverId)
    const first = result.workspace.channels.find(
      (channel) => channel.server_id === result.serverId && channel.kind === 'text',
    )
    setActiveChannelId(first?.id ?? null)
  }

  async function handleImportedServer(result: Awaited<ReturnType<typeof importServerTemplate>>) {
    setWorkspace(result.workspace)
    setActiveServerId(result.serverId)
    if (user) localStorage.setItem(serverKey(user.id), result.serverId)
    const first =
      result.workspace.channels.find((channel) => channel.id === result.firstChannelId) ??
      result.workspace.channels.find(
        (channel) => channel.server_id === result.serverId && channel.kind === 'text',
      )
    setActiveChannelId(first?.id ?? null)
  }

  function handleInvite() {
    if (!user || !activeServer) return
    setInviteOpen(true)
  }

  async function handleReorderServers(orderedIds: string[]) {
    if (!user) return
    const byId = new Map(workspace.servers.map((server) => [server.id, server]))
    const ordered = orderedIds.flatMap((id) => {
      const server = byId.get(id)
      return server ? [server] : []
    })
    setWorkspace((current) => ({
      ...current,
      servers: [
        ...ordered,
        ...current.servers.filter((server) => !orderedIds.includes(server.id)),
      ],
    }))
    try {
      await reorderServers(orderedIds, user.id)
    } catch {
      void loadWorkspace(user.id, true).then(setWorkspace)
    }
  }

  async function handleStatusChange(status: MemberStatus) {
    setManualStatusPreference(status)
    setWorkspace((current) => ({
      ...current,
      members: current.members.map((member) =>
        member.id === user?.id ? { ...member, status } : member,
      ),
    }))
    if (configured && user) {
      const { error } = await supabase.from('profiles').update({ status }).eq('id', user.id)
      if (error) console.error('[Vyrara] Durum güncellenemedi:', error.message)
      await refreshProfile()
    }
  }

  async function handleReorderChannels(
    updates: Array<{ id: string; position: number; category_id: string | null }>,
  ) {
    setWorkspace((current) => ({
      ...current,
      channels: current.channels
        .map((ch) => {
          const hit = updates.find((u) => u.id === ch.id)
          return hit ? { ...ch, position: hit.position, category_id: hit.category_id } : ch
        })
        .sort((a, b) => a.position - b.position),
    }))
    try {
      await reorderChannels(updates)
      invalidateWorkspace(user?.id)
    } catch (cause) {
      setToast(errorMessage(cause, t('shell.channelOrderFailed')))
      await reloadWorkspace()
    }
  }

  async function handleJoinedServer(serverId: string) {
    invalidateWorkspace(user?.id)
    const next = await loadWorkspace(user?.id ?? null, true)
    setWorkspace(next)
    setActiveServerId(serverId)
    if (user) localStorage.setItem(serverKey(user.id), serverId)
    const first = next.channels.find(
      (channel) => channel.server_id === serverId && channel.kind === 'text',
    )
    setActiveChannelId(first?.id ?? null)
    setToast(t('shell.joinedServer'))
  }

  function handleNavigateServerChannel(serverId: string, channelId: string) {
    setActiveServerId(serverId)
    setActiveChannelId(channelId)
    if (user) {
      localStorage.setItem(serverKey(user.id), serverId)
      localStorage.setItem(channelKey(user.id, serverId), channelId)
    }
  }

  const renderSidebar = (hideUserPanel: boolean) => (
    <ChannelSidebar
      server={activeServer}
      channels={serverChannels}
      categories={serverCategories}
      activeChannelId={activeChannel?.id ?? null}
      onCreateChannel={openCreateChannel}
      onSelectChannel={selectChannel}
      onOpenSettings={() => {
        setDrawer(null)
        setSettingsOpen(true)
      }}
      onOpenServerSettings={() => setServerSettingsOpen(true)}
      onOpenProfile={() => setProfileMember(profile ?? null)}
      onOpenFriends={() => setFriendsOpen(true)}
      onInvite={() => void handleInvite()}
      canManage={canManage}
      canOpenServerSettings={canManage || canManageExpressions}
      canLeaveServer={Boolean(activeServer && user && activeServer.owner_id !== user.id)}
      onLeaveServer={() => setLeaveServerOpen(true)}
      onChangeStatus={(status) => void handleStatusChange(status)}
      onReorderChannels={(updates) => void handleReorderChannels(updates)}
      hideUserPanel={hideUserPanel}
      channelsWidth={channelsWidth}
      onChannelsWidthCommit={handleChannelsWidthCommit}
    />
  )

  return (
    <div className="app-shell" {...swipeHandlers}>
      <ServerRail
        servers={workspace.servers}
        activeServerId={activeServer?.id ?? null}
        onSelect={selectServer}
        onAdd={() => setCreateOpen(true)}
        onHome={() => navigate('/dm')}
        onExplore={() => navigate('/explore')}
        onReorderServers={(ids) => void handleReorderServers(ids)}
      />

      {renderSidebar(true)}

      <UserPanel
        onOpenProfile={() => setProfileMember(profile ?? null)}
        onOpenFriends={() => setFriendsOpen(true)}
        onOpenSettings={() => {
          setDrawer(null)
          setSettingsOpen(true)
        }}
        onChangeStatus={(status) => void handleStatusChange(status)}
      />

      <ChatPanel
        channel={activeChannel}
        memberCount={activeMembers.length}
        membersOpen={membersOpen}
        onToggleMembers={() => {
          if (window.innerWidth <= 1180) {
            setDrawer((curr) => (curr === 'members' ? null : 'members'))
          } else {
            setMembersOpen((open) => !open)
          }
        }}
        onOpenChannels={() => setDrawer('channels')}
        onOpenProfile={setProfileMember}
        onNavigateServerChannel={handleNavigateServerChannel}
        onServerJoined={(serverId) => void handleJoinedServer(serverId)}
        onGoToServer={selectServer}
        members={activeMembers}
        primaryRoleByUser={primaryRoles}
        currentUserId={user?.id ?? null}
        currentUsername={profile?.username ?? null}
        configured={configured}
      />

      {membersOpen && (
        <MemberList
          members={activeMembers}
          roles={workspace.roles.filter((r) => r.server_id === activeServer?.id)}
          memberRoles={workspace.memberRoles.filter((mr) => mr.server_id === activeServer?.id)}
          onOpenProfile={setProfileMember}
        />
      )}

      <MobileNav
        membersOpen={drawer === 'members'}
        onOpenServers={() => setDrawer('servers')}
        onOpenChannels={() => setDrawer('channels')}
        onOpenFriends={() => setFriendsOpen(true)}
        onToggleMembers={() => setDrawer((curr) => (curr === 'members' ? null : 'members'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Overlay
        open={drawer !== null}
        onClose={() => setDrawer(null)}
        labelledBy="drawer-title"
        variant="side"
        className={`app-drawer${drawer === 'members' ? ' app-drawer--members' : ''}`}
      >
        <h2 id="drawer-title" className="visually-hidden">
          {drawer === 'servers'
            ? t('dm.servers')
            : drawer === 'members'
              ? t('shell.members')
              : t('chat.channelsTitle')}
        </h2>
        {drawer === 'members' ? (
          <div className="mobile-members-sheet">
            <header className="mobile-members-sheet__head">
              <div>
                <span className="auth-eyebrow">{t('shell.membersEyebrow')}</span>
                <h3>
                  {activeServer?.name ?? t('shell.members')} ({activeMembers.length})
                </h3>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label={t('shell.closeMembers')}
                onClick={() => setDrawer(null)}
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </header>
            <MemberList
              members={activeMembers}
              roles={workspace.roles.filter((r) => r.server_id === activeServer?.id)}
              memberRoles={workspace.memberRoles.filter((mr) => mr.server_id === activeServer?.id)}
              onOpenProfile={(member) => {
                setDrawer(null)
                setProfileMember(member)
              }}
            />
          </div>
        ) : (
          <>
            <ServerRail
              servers={workspace.servers}
              activeServerId={activeServer?.id ?? null}
              onSelect={selectServer}
              onAdd={() => {
                setDrawer(null)
                setCreateOpen(true)
              }}
              onHome={() => {
                setDrawer(null)
                navigate('/dm')
              }}
              onExplore={() => {
                setDrawer(null)
                navigate('/explore')
              }}
              onReorderServers={(ids) => void handleReorderServers(ids)}
            />
            {renderSidebar(false)}
          </>
        )}
      </Overlay>

      {toast && (
        <div className="toast" role="status">
          <i className="fa-solid fa-circle-check" aria-hidden="true" /> {toast}
        </div>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CreateServerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateServer}
        onJoined={handleJoinedServer}
        onImported={handleImportedServer}
      />
      <ServerSettingsModal
        open={serverSettingsOpen}
        onClose={() => setServerSettingsOpen(false)}
        server={activeServer}
        channels={serverChannels}
        categories={serverCategories}
        canManage={canManage}
        canManageExpressions={canManageExpressions}
        onChanged={() => void reloadWorkspace()}
        onDeleteServer={() => setDeleteServerOpen(true)}
      />
      <CreateChannelModal
        open={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        serverId={activeServer?.id ?? null}
        categories={serverCategories}
        presetCategoryId={presetCategoryId}
        onChanged={() => void reloadWorkspace()}
      />
      <DeleteServerModal
        open={deleteServerOpen}
        onClose={() => setDeleteServerOpen(false)}
        server={activeServer}
        onDeleted={(id) => void handleServerDeleted(id)}
      />
      <ServerInviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        server={activeServer}
        channels={serverChannels}
        currentUserId={user?.id ?? null}
      />
      <LeaveServerModal
        open={leaveServerOpen}
        onClose={() => setLeaveServerOpen(false)}
        server={activeServer}
        userId={user?.id ?? null}
        onLeft={(id) => void handleServerLeft(id)}
      />
      <UpdateNotesModal />
      <UserProfileModal
        open={profileMember !== null}
        onClose={() => setProfileMember(null)}
        member={profileMember}
        joinedAt={
          profileMember && activeServer
            ? (workspace.memberJoinedAt[`${activeServer.id}:${profileMember.id}`] ?? null)
            : null
        }
        roles={
          profileMember && activeServer
            ? workspace.roles.filter(
                (r) =>
                  r.server_id === activeServer.id &&
                  workspace.memberRoles.some(
                    (mr) =>
                      mr.server_id === activeServer.id &&
                      mr.user_id === profileMember.id &&
                      mr.role_id === r.id,
                  ),
              )
            : []
        }
        onMessage={(member) => navigate(`/dm?user=${encodeURIComponent(member.username)}`)}
        onEditSelf={() => {
          setProfileMember(null)
          setProfileOpen(true)
        }}
      />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <FriendsModal
        open={friendsOpen}
        onClose={() => setFriendsOpen(false)}
        onOpenDm={(friend) => setDmFriend(friend)}
      />
      <DmModal
        open={dmFriend !== null}
        onClose={() => setDmFriend(null)}
        friend={dmFriend}
        currentUserId={user?.id ?? null}
      />
      <RulesConsentModal />
      <PermissionOnboardingModal />
    </div>
  )
}
