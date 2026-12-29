import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { UserPanel } from '@/components/app/UserPanel'
import { SidebarResizeHandle } from '@/components/app/SidebarResizeHandle'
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
  /** Kaydedilmiş kanal listesi genişliği (boyutlandırma tutamacı için). */
  channelsWidth?: number | null
  onChannelsWidthCommit?: (width: number | null) => void
}

const NO_CATEGORY_DROP_ID = '__vyrara_no_category__'

function categoryDropId(categoryId: string | null): string {
  return `category:${categoryId ?? NO_CATEGORY_DROP_ID}`
}

const collisionDetection: CollisionDetection = (args) =>
  pointerWithin(args).length > 0 ? pointerWithin(args) : closestCenter(args)

interface ChannelRowProps {
  channel: Channel
  isActive: boolean
  canDrag: boolean
  transitionDuration: number
  suppressClickRef: { current: boolean }
  onSelect: (channelId: string) => void
}

const ChannelRow = memo(function ChannelRow({
  channel,
  isActive,
  canDrag,
  transitionDuration,
  suppressClickRef,
  onSelect,
}: ChannelRowProps) {
  const { t } = useI18n()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: channel.id,
    disabled: !canDrag,
    data: { type: 'channel', categoryId: channel.category_id ?? null },
    transition: { duration: transitionDuration, easing: 'ease' },
  })
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  return (
    <button
      ref={setNodeRef}
      style={style}
      className={`channel-item ${isActive ? 'is-active' : ''} ${isDragging ? 'is-dragging' : ''}`}
      type="button"
      data-dnd-draggable={canDrag ? 'true' : undefined}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false
          return
        }
        onSelect(channel.id)
      }}
      aria-current={isActive ? 'true' : undefined}
      {...attributes}
      {...listeners}
    >
      <i
        className={`fa-solid ${channel.kind === 'voice' ? 'fa-volume-high' : 'fa-hashtag'}`}
        aria-hidden="true"
      />
      <span>{channel.name}</span>
      {channel.kind === 'voice' && (
        <span className="channel-item__live">{t('sidebar.liveBadge')}</span>
      )}
    </button>
  )
})

interface ChannelGroupProps {
  categoryId: string | null
  title: string
  items: Channel[]
  isCollapsed: boolean
  canDrag: boolean
  canManage: boolean
  transitionDuration: number
  activeChannelId: string | null
  suppressClickRef: { current: boolean }
  onToggleCollapse?: () => void
  addTitle: string
  addAriaLabel: string
  onCreateChannel: () => void
  onSelectChannel: (channelId: string) => void
  children?: React.ReactNode
}

function ChannelGroup({
  categoryId,
  title,
  items,
  isCollapsed,
  canDrag,
  canManage,
  transitionDuration,
  activeChannelId,
  suppressClickRef,
  onToggleCollapse,
  addTitle,
  addAriaLabel,
  onCreateChannel,
  onSelectChannel,
  children,
}: ChannelGroupProps) {
  const { t } = useI18n()
  const { setNodeRef, isOver } = useDroppable({
    id: categoryDropId(categoryId),
    data: { type: 'category', categoryId },
    disabled: !canDrag,
  })

  return (
    <section
      ref={setNodeRef}
      className={`channel-group${isOver ? ' is-drop-target' : ''}`}
    >
      <div className="channel-group__head">
        {onToggleCollapse ? (
          <button
            className="channel-group__title channel-group__title--button"
            type="button"
            aria-expanded={!isCollapsed}
            onClick={onToggleCollapse}
          >
            <i
              className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`}
              aria-hidden="true"
            />
            {title}
          </button>
        ) : (
          <h3 className="channel-group__title">{title}</h3>
        )}
        {canManage && (
          <button
            className="channel-group__add"
            type="button"
            title={addTitle}
            aria-label={addAriaLabel}
            onClick={onCreateChannel}
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
          </button>
        )}
      </div>
      {!isCollapsed && (
        <>
          <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            {items.map((channel) => (
              <ChannelRow
                key={channel.id}
                channel={channel}
                isActive={channel.id === activeChannelId}
                canDrag={canDrag}
                transitionDuration={transitionDuration}
                suppressClickRef={suppressClickRef}
                onSelect={onSelectChannel}
              />
            ))}
          </SortableContext>
          {items.length === 0 && <p className="channel-group__empty">{t('sidebar.noChannels')}</p>}
          {children}
        </>
      )}
    </section>
  )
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
  channelsWidth = null,
  onChannelsWidthCommit,
}: ChannelSidebarProps) {
  const canOpenSettings = canOpenServerSettings ?? canManage
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const cancelDragRef = useRef(false)
  const suppressClickRef = useRef(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const menuRootRef = useRef<HTMLDivElement>(null)
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  const transitionDuration = reducedMotion ? 0 : 180

  const canDrag = Boolean(canManage && onReorderChannels)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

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

  const channelsByCategory = useMemo(() => {
    const map = new Map<string | null, Channel[]>()
    for (const channel of channels) {
      const key = channel.category_id ?? null
      const list = map.get(key) ?? []
      list.push(channel)
      map.set(key, list)
    }
    for (const list of map.values()) list.sort((a, b) => a.position - b.position)
    return map
  }, [channels])

  // Fare/dokunmatik sürüklemede Esc: dnd-kit'in KeyboardSensor'ü yalnızca klavye içindir.
  useEffect(() => {
    if (!activeDragId) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') cancelDragRef.current = true
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [activeDragId])

  function handleDragStart(event: DragStartEvent) {
    cancelDragRef.current = false
    setActiveDragId(String(event.active.id))
  }

  function handleDragMove(event: DragMoveEvent) {
    // Liste kenarına gelince otomatik kaydır.
    const scroller = scrollRef.current
    if (!scroller) return
    const pointerY = (event.activatorEvent as PointerEvent).clientY + event.delta.y
    const rect = scroller.getBoundingClientRect()
    const EDGE = 48
    if (pointerY > rect.bottom - EDGE && pointerY <= rect.bottom) {
      scroller.scrollTop += 10
    } else if (pointerY < rect.top + EDGE && pointerY >= rect.top) {
      scroller.scrollTop -= 10
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null)
    if (cancelDragRef.current) {
      cancelDragRef.current = false
      return
    }
    if (!canDrag || !onReorderChannels) return
    const activeId = String(event.active.id)
    const dragged = channels.find((c) => c.id === activeId)
    const over = event.over
    if (!dragged || !over) return

    const sourceCategoryId = dragged.category_id ?? null
    let targetCategoryId: string | null = sourceCategoryId
    let insertAfter = false
    let targetChannelId: string | null = null

    const overData = over.data.current as { type?: string; categoryId?: string | null } | undefined
    if (overData?.type === 'category') {
      targetCategoryId = overData.categoryId ?? null
    } else {
      targetChannelId = String(over.id)
      if (targetChannelId === activeId) return
      const targetChannel = channels.find((c) => c.id === targetChannelId)
      if (!targetChannel) return
      targetCategoryId = targetChannel.category_id ?? null
      const pointerY =
        (event.activatorEvent as PointerEvent).clientY + event.delta.y
      insertAfter = pointerY > over.rect.top + over.rect.height / 2
    }

    const affected = new Set<string | null>([sourceCategoryId, targetCategoryId])
    const updates: Array<{ id: string; position: number; category_id: string | null }> = []
    for (const catId of affected) {
      const list = (channelsByCategory.get(catId) ?? []).filter((c) => c.id !== activeId)
      if (catId === targetCategoryId) {
        if (targetChannelId) {
          const index = list.findIndex((c) => c.id === targetChannelId)
          const at = index >= 0 ? index + (insertAfter ? 1 : 0) : list.length
          list.splice(at, 0, { ...dragged, category_id: targetCategoryId })
        } else {
          list.push({ ...dragged, category_id: targetCategoryId })
        }
      }
      list.forEach((channel, index) => {
        updates.push({ id: channel.id, position: index, category_id: catId })
      })
    }
    if (updates.length === 0) return
    suppressClickRef.current = true
    window.setTimeout(() => {
      suppressClickRef.current = false
    }, 120)
    onReorderChannels(updates)
  }

  const activeChannel = activeDragId
    ? (channels.find((c) => c.id === activeDragId) ?? null)
    : null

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

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          cancelDragRef.current = false
          setActiveDragId(null)
        }}
      >
        <div className="channel-sidebar__scroll" ref={scrollRef}>
          {server?.description && (
            <p className="channel-sidebar__description">{server.description}</p>
          )}

          {categories.map((category) => {
            const isCollapsed = collapsed[category.id] ?? false
            return (
              <ChannelGroup
                key={category.id}
                categoryId={category.id}
                title={category.name.toUpperCase()}
                items={channelsByCategory.get(category.id) ?? []}
                isCollapsed={isCollapsed}
                canDrag={canDrag}
                canManage={canManage}
                transitionDuration={transitionDuration}
                activeChannelId={activeChannelId}
                suppressClickRef={suppressClickRef}
                onToggleCollapse={() =>
                  setCollapsed((current) => ({ ...current, [category.id]: !isCollapsed }))
                }
                addTitle={t('sidebar.addChannelToCategory')}
                addAriaLabel={t('sidebar.addChannelToCategoryAria').replace('{name}', category.name)}
                onCreateChannel={() => onCreateChannel(category.id)}
                onSelectChannel={onSelectChannel}
              />
            )
          })}

          <ChannelGroup
            categoryId={null}
            title={t('shell.channels').toUpperCase()}
            items={channelsByCategory.get(null) ?? []}
            isCollapsed={false}
            canDrag={canDrag}
            canManage={canManage}
            transitionDuration={transitionDuration}
            activeChannelId={activeChannelId}
            suppressClickRef={suppressClickRef}
            addTitle={t('sidebar.addChannelOrCategory')}
            addAriaLabel={t('sidebar.addChannelOrCategory')}
            onCreateChannel={() => onCreateChannel(null)}
            onSelectChannel={onSelectChannel}
          />
        </div>

        <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
          {activeChannel ? (
            <div className="channel-item dnd-overlay-item is-active" aria-hidden="true">
              <i
                className={`fa-solid ${activeChannel.kind === 'voice' ? 'fa-volume-high' : 'fa-hashtag'}`}
                aria-hidden="true"
              />
              <span>{activeChannel.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {onChannelsWidthCommit && (
        <SidebarResizeHandle width={channelsWidth} onCommit={onChannelsWidthCommit} />
      )}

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
