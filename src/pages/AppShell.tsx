import { useEffect, useState } from 'react'
import { ChannelSidebar } from '@/components/app/ChannelSidebar'
import { ChatPanel } from '@/components/app/ChatPanel'
import { CreateServerModal } from '@/components/app/CreateServerModal'
import { MemberList } from '@/components/app/MemberList'
import { MobileNav } from '@/components/app/MobileNav'
import { ServerRail } from '@/components/app/ServerRail'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { createServer, loadWorkspace } from '@/lib/workspace'
import { supabase } from '@/lib/supabase'
import type { MemberStatus, Workspace } from '@/types/workspace'
import '@/styles/workspace.css'
import '@/styles/overlay.css'

type Drawer = 'servers' | 'channels' | null

export function AppShell() {
  const { user, configured, refreshProfile } = useAuth()
  const [workspace, setWorkspace] = useState<Workspace>({
    servers: [],
    channels: [],
    members: [],
  })
  const [activeServerId, setActiveServerId] = useState<string | null>(null)
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null)
  const [drawer, setDrawer] = useState<Drawer>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [membersOpen, setMembersOpen] = useState(true)

  useEffect(() => {
    let active = true
    void loadWorkspace(user?.id ?? null).then((next) => {
      if (!active) return
      setWorkspace(next)
      const serverId = next.servers[0]?.id ?? null
      const channelId =
        next.channels.find((channel) => channel.server_id === serverId && channel.kind === 'text')
          ?.id ??
        next.channels.find((channel) => channel.server_id === serverId)?.id ??
        null
      setActiveServerId(serverId)
      setActiveChannelId(channelId)
    })
    return () => {
      active = false
    }
  }, [user?.id])

  const activeServer = workspace.servers.find((server) => server.id === activeServerId) ?? null
  const serverChannels = workspace.channels.filter(
    (channel) => channel.server_id === activeServer?.id,
  )
  const activeChannel =
    serverChannels.find((channel) => channel.id === activeChannelId) ??
    serverChannels.find((channel) => channel.kind === 'text') ??
    null

  function selectServer(serverId: string) {
    setActiveServerId(serverId)
    const first = workspace.channels.find(
      (channel) => channel.server_id === serverId && channel.kind === 'text',
    )
    setActiveChannelId(first?.id ?? null)
    setDrawer(null)
  }

  function selectChannel(channelId: string) {
    setActiveChannelId(channelId)
    setDrawer(null)
  }

  async function handleCreateServer(name: string) {
    const result = await createServer(name, user?.id ?? null)
    setWorkspace(result.workspace)
    setActiveServerId(result.serverId)
    const first = result.workspace.channels.find(
      (channel) => channel.server_id === result.serverId && channel.kind === 'text',
    )
    setActiveChannelId(first?.id ?? null)
  }

  async function handleStatusChange(status: MemberStatus) {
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

  const sidebar = (
    <ChannelSidebar
      server={activeServer}
      channels={serverChannels}
      activeChannelId={activeChannel?.id ?? null}
      onSelectChannel={selectChannel}
      onOpenSettings={() => {
        setDrawer(null)
        setSettingsOpen(true)
      }}
      onChangeStatus={(status) => void handleStatusChange(status)}
    />
  )

  return (
    <div className="app-shell">
      <ServerRail
        servers={workspace.servers}
        activeServerId={activeServer?.id ?? null}
        onSelect={selectServer}
        onAdd={() => setCreateOpen(true)}
      />

      {sidebar}

      <ChatPanel
        channel={activeChannel}
        memberCount={workspace.members.length}
        membersOpen={membersOpen}
        onToggleMembers={() => setMembersOpen((open) => !open)}
        onOpenChannels={() => setDrawer('channels')}
        members={workspace.members}
        currentUserId={user?.id ?? null}
        configured={configured}
      />

      {membersOpen && <MemberList members={workspace.members} />}

      <MobileNav
        membersOpen={membersOpen}
        onOpenServers={() => setDrawer('servers')}
        onOpenChannels={() => setDrawer('channels')}
        onToggleMembers={() => setMembersOpen((open) => !open)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Overlay
        open={drawer !== null}
        onClose={() => setDrawer(null)}
        labelledBy="drawer-title"
        variant="side"
        className="app-drawer"
      >
        <h2 id="drawer-title" className="visually-hidden">
          {drawer === 'servers' ? 'Sunucular' : 'Kanallar'}
        </h2>
        <ServerRail
          servers={workspace.servers}
          activeServerId={activeServer?.id ?? null}
          onSelect={selectServer}
          onAdd={() => {
            setDrawer(null)
            setCreateOpen(true)
          }}
          layout="horizontal"
        />
        {sidebar}
      </Overlay>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CreateServerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateServer}
      />
    </div>
  )
}
