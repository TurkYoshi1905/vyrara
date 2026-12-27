import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { UserPanel } from '@/components/app/UserPanel'
import { useI18n } from '@/hooks/useI18n'
import type { ChannelCategory, MemberStatus } from '@/types/workspace'
import type { Channel, Server } from '@/types/workspace'

interface ChannelSidebarProps {
  server: Server | null
  channels: Channel[]
  categories: ChannelCategory[]
  activeChannelId: string | null
  onCreateChannel: (categoryId: string | null) => void
  onSelectChannel: (channelId: string) => void
  onOpenSettings: () => void
  onOpenServerSettings: () => void
  onOpenProfile: () => void
  onOpenFriends: () => void
  onInvite: () => void
  canManage: boolean
  /** manage_expressions sahipleri de ayarları (yalnızca İfadeler sekmesinden) açabilir. */
  canOpenServerSettings?: boolean
  canLeaveServer?: boolean
  onLeaveServer?: () => void
  onChangeStatus: (status: MemberStatus) => void
  onReorderChannels?: (
    updates: Array<{ id: string; position: number; category_id: string | null }>,
  ) => void
  /** Desktop/tablet kabuğunda UserPanel ray+sidebar boyunca taşındığında gizlenir. */
  hideUserPanel?: boolean
}

export function ChannelSidebar({
  server,
  channels,
  categories,
  activeChannelId,
  onCreateChannel,
  onSelectChannel,
  onOpenSettings,
  onOpenServerSettings,
  onOpenProfile,
  onOpenFriends,
  onInvite,
  canManage,
  canOpenServerSettings,
  canLeaveServer = false,
  onLeaveServer,
  onChangeStatus,
  onReorderChannels,
  hideUserPanel = false,
}: ChannelSidebarProps) {
  const canOpenSettings = canOpenServerSettings ?? canManage
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [dragMode, setDragMode] = useState<'before' | 'after'>('before')
  const suppressClickRef = useRef(false)
  const dragTargetRef = useRef<
    | { type: 'channel'; id: string; mode: 'before' | 'after' }
    | { type: 'category'; id: string | null }
    | null
  >(null)
  const menuRootRef = useRef<HTMLDivElement>(null)

  // Sunucu/kanal değişiminde menü açık kalmaz.
  useEffect(() => {
    setMenuOpen(false)
  }, [server?.id, activeChannelId])

  useEffect(() => {
    if (!menuOpen) return
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const root = menuRootRef.current
      const target = event.target as Node & { closest?: (s: string) => Element | null }
      const insideMenu = typeof target.closest === 'function' && target.closest('.server-menu')
      if (root && !root.contains(target) && !insideMenu) setMenuOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown, { passive: true })
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  function handleDropOnChannel(
    targetChannel: Channel,
    mode: 'before' | 'after' = 'before',
    draggedIdOverride?: string,
  ) {
    const activeDraggedId = draggedIdOverride ?? draggedId
    if (!canManage || !onReorderChannels || !activeDraggedId || activeDraggedId === targetChannel.id) {
      setDraggedId(null)
      setDragOverId(null)
      return
    }
    const dragged = channels.find((c) => c.id === activeDraggedId)
    if (!dragged) return

    const targetCat = targetChannel.category_id ?? null
    const siblings = channels
      .filter((c) => (c.category_id ?? null) === targetCat && c.id !== dragged.id)
      .sort((a, b) => a.position - b.position)
    const foundIndex = siblings.findIndex((c) => c.id === targetChannel.id)
    const insertIndex =
      foundIndex >= 0 ? foundIndex + (mode === 'after' ? 1 : 0) : siblings.length
    siblings.splice(insertIndex, 0, {
      ...dragged,
      category_id: targetCat,
    })

    const updates = siblings.map((c, idx) => ({
      id: c.id,
      position: idx,
      category_id: targetCat,
    }))
    setDraggedId(null)
    setDragOverId(null)
    onReorderChannels(updates)
  }

  function handleDropOnCategory(targetCat: string | null, draggedIdOverride?: string) {
    const activeDraggedId = draggedIdOverride ?? draggedId
    if (!canManage || !onReorderChannels || !activeDraggedId) {
      setDraggedId(null)
      setDragOverId(null)
      return
    }
    const dragged = channels.find((c) => c.id === activeDraggedId)
    if (!dragged) return
    const siblings = channels
      .filter((c) => (c.category_id ?? null) === targetCat && c.id !== dragged.id)
      .sort((a, b) => a.position - b.position)
    siblings.push({ ...dragged, category_id: targetCat })
    const updates = siblings.map((c, idx) => ({
      id: c.id,
      position: idx,
      category_id: targetCat,
    }))
    setDraggedId(null)
    setDragOverId(null)
    onReorderChannels(updates)
  }

  function startChannelDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    channel: Channel,
  ) {
    if (!canManage || !onReorderChannels) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const startY = event.clientY
    const pointerId = event.pointerId
    const isTouch = event.pointerType !== 'mouse'
    const state = { active: false, timer: 0 }
    if (isTouch) {
      state.timer = window.setTimeout(() => {
        state.active = true
        setDraggedId(channel.id)
        suppressClickRef.current = true
      }, 220)
    }
    function onMove(ev: PointerEvent) {
      if (ev.pointerId !== pointerId) return
      if (!state.active) {
        if (!isTouch && Math.abs(ev.clientY - startY) > 6) {
          state.active = true
          setDraggedId(channel.id)
          suppressClickRef.current = true
        } else {
          return
        }
      }
      ev.preventDefault()
      const el = document.elementFromPoint(ev.clientX, ev.clientY) as Element | null
      const channelEl = el?.closest?.('[data-channel-drop]') as HTMLElement | null
      if (channelEl?.dataset.channelDrop) {
        const targetId = channelEl.dataset.channelDrop
        if (targetId !== channel.id) {
          const rect = channelEl.getBoundingClientRect()
          const mode = ev.clientY > rect.top + rect.height / 2 ? 'after' : 'before'
          setDragOverId(targetId)
          setDragMode(mode)
          dragTargetRef.current = { type: 'channel', id: targetId, mode }
        } else {
          setDragOverId(null)
          dragTargetRef.current = null
        }
        return
      }
      const categoryEl = el?.closest?.('[data-category-drop]') as HTMLElement | null
      if (categoryEl) {
        setDragOverId(null)
        dragTargetRef.current = {
          type: 'category',
          id: categoryEl.dataset.categoryDrop ? categoryEl.dataset.categoryDrop : null,
        }
        return
      }
      dragTargetRef.current = null
      setDragOverId(null)
    }
    function onUp(ev: PointerEvent) {
      if (ev.pointerId !== pointerId) return
      window.clearTimeout(state.timer)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (state.active) {
        const target = dragTargetRef.current
        if (target?.type === 'channel') {
          const tc = channels.find((c) => c.id === target.id)
          if (tc) handleDropOnChannel(tc, target.mode, channel.id)
        } else if (target?.type === 'category') {
          handleDropOnCategory(target.id, channel.id)
        }
        suppressClickRef.current = true
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 80)
      }
      setDraggedId(null)
      setDragOverId(null)
      dragTargetRef.current = null
    }
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  function renderChannel(channel: Channel) {
    return (
      <button
        key={channel.id}
        className={`channel-item ${channel.id === activeChannelId ? 'is-active' : ''} ${draggedId === channel.id ? 'is-dragging' : ''} ${dragOverId === channel.id ? 'is-drag-over' : ''}`}
        type="button"
        data-channel-drop={channel.id}
        data-drop-pos={dragOverId === channel.id ? dragMode : undefined}
        onPointerDown={(event) => startChannelDrag(event, channel)}
        onClick={() => {
          if (suppressClickRef.current) return
          onSelectChannel(channel.id)
        }}
        aria-current={channel.id === activeChannelId ? 'true' : undefined}
      >
        <i
          className={`fa-solid ${channel.kind === 'voice' ? 'fa-volume-high' : 'fa-hashtag'}`}
          aria-hidden="true"
        />
        <span>{channel.name}</span>
        {channel.kind === 'voice' && <span className="channel-item__live">{t('sidebar.liveBadge')}</span>}
      </button>
    )
  }

  return (
    <aside className="channel-sidebar" aria-label={t('sidebar.channelsAria')}>
      <header className="channel-sidebar__head" ref={menuRootRef}>
        <button
          className="channel-sidebar__title"
          type="button"
          aria-label={t('sidebar.openServerMenu')}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{server?.name ?? 'Vyrara'}</span>
          <i className="fa-solid fa-chevron-down" aria-hidden="true" />
        </button>
      </header>

      {menuOpen && (
        <div className="server-menu" role="menu" aria-label={t('sidebar.serverMenu')}>
          <button
            className="server-menu__item"
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false)
              onInvite()
            }}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
            <span>{t('sidebar.inviteMember')}</span>
          </button>
          {canOpenSettings && (
            <button
              className="server-menu__item"
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onOpenServerSettings()
              }}
            >
              <i className="fa-solid fa-gear" aria-hidden="true" />
              <span>{t('sidebar.serverSettings')}</span>
            </button>
          )}
          {canLeaveServer && onLeaveServer && (
            <button
              className="server-menu__item server-menu__item--danger"
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onLeaveServer()
              }}
            >
              <i className="fa-solid fa-door-open" aria-hidden="true" />
              <span>{t('sidebar.leaveServer')}</span>
            </button>
          )}
        </div>
      )}

      <div className="channel-sidebar__scroll">
        {server?.description && (
          <p className="channel-sidebar__description">{server.description}</p>
        )}

        {categories.map((category) => {
          const items = channels.filter((channel) => channel.category_id === category.id)
          const isCollapsed = collapsed[category.id] ?? false
          return (
            <section
              key={category.id}
              className="channel-group"
              data-category-drop={category.id}
            >
              <div className="channel-group__head">
                <button
                  className="channel-group__title channel-group__title--button"
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setCollapsed((current) => ({ ...current, [category.id]: !isCollapsed }))
                  }
                >
                  <i
                    className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`}
                    aria-hidden="true"
                  />
                  {category.name.toUpperCase()}
                </button>
                {canManage && (
                  <button
                    className="channel-group__add"
                    type="button"
                    title={t('sidebar.addChannelToCategory')}
                    aria-label={t('sidebar.addChannelToCategoryAria').replace('{name}', category.name)}
                    onClick={() => onCreateChannel(category.id)}
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" />
                  </button>
                )}
              </div>
              {!isCollapsed && (
                <>
                  {items.map(renderChannel)}
                  {items.length === 0 && <p className="channel-group__empty">{t('sidebar.noChannels')}</p>}
                </>
              )}
            </section>
          )
        })}

        <section
          className="channel-group channel-group--spaced"
          data-category-drop=""
        >
          <div className="channel-group__head">
            <h3 className="channel-group__title">{t('shell.channels').toUpperCase()}</h3>
            {canManage && (
              <button
                className="channel-group__add"
                type="button"
                title={t('sidebar.addChannelOrCategory')}
                aria-label={t('sidebar.addChannelOrCategory')}
                onClick={() => onCreateChannel(null)}
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
              </button>
            )}
          </div>
          {channels.filter((channel) => !channel.category_id).map(renderChannel)}
        </section>
      </div>

      {!hideUserPanel && (
        <UserPanel
          onOpenProfile={onOpenProfile}
          onOpenFriends={onOpenFriends}
          onOpenSettings={onOpenSettings}
          onChangeStatus={onChangeStatus}
        />
      )}
    </aside>
  )
}
