import { memo, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import type { Server } from '@/types/workspace'

interface ServerRailProps {
  servers: Server[]
  activeServerId: string | null
  onSelect: (serverId: string) => void
  onAdd: () => void
  onHome: () => void
  /** @deprecated Ray her ekranda diktir; geriye dönük uyumluluk için kabul edilir. */
  layout?: 'vertical' | 'horizontal'
  homeActive?: boolean
  exploreActive?: boolean
  onExplore?: () => void
  onReorderServers?: (orderedIds: string[]) => void | Promise<void>
}

interface ServerRailItemProps {
  server: Server
  isActive: boolean
  canDrag: boolean
  transitionDuration: number
  suppressClickRef: { current: boolean }
  onSelect: (serverId: string) => void
}

const ServerRailItem = memo(function ServerRailItem({
  server,
  isActive,
  canDrag,
  transitionDuration,
  suppressClickRef,
  onSelect,
}: ServerRailItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: server.id,
    disabled: !canDrag,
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
      className={`server-rail__item${isActive ? ' is-active' : ''}${isDragging ? ' is-dragging' : ''}`}
      type="button"
      data-dnd-draggable={canDrag ? 'true' : undefined}
      title={server.description ?? server.name}
      aria-label={server.name}
      aria-current={isActive ? 'true' : undefined}
      onClick={(event) => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false
          event.preventDefault()
          return
        }
        onSelect(server.id)
      }}
      {...attributes}
      {...listeners}
    >
      {server.icon_url ? (
        <img src={server.icon_url} alt="" draggable={false} />
      ) : (
        <span>{server.name.trim().slice(0, 1).toUpperCase()}</span>
      )}
    </button>
  )
})

export function ServerRail({
  servers,
  activeServerId,
  onSelect,
  onAdd,
  onHome,
  homeActive = false,
  exploreActive = false,
  onExplore,
  onReorderServers,
}: ServerRailProps) {
  const { t } = useI18n()
  const homeLabel = homeActive ? t('dm.title') : t('dm.serverHome')
  const suppressClickRef = useRef(false)
  const cancelDragRef = useRef(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  const transitionDuration = reducedMotion ? 0 : 180
  const canDrag = Boolean(onReorderServers)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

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
    // Liste kenarına gelince otomatik kaydır (ChannelSidebar ile aynı eşikler).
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
    if (!onReorderServers || !event.over) return
    const activeId = String(event.active.id)
    const overId = String(event.over.id)
    if (activeId === overId) return
    const oldIndex = servers.findIndex((server) => server.id === activeId)
    const newIndex = servers.findIndex((server) => server.id === overId)
    if (oldIndex < 0 || newIndex < 0) return
    suppressClickRef.current = true
    window.setTimeout(() => {
      suppressClickRef.current = false
    }, 120)
    void onReorderServers(arrayMove(servers, oldIndex, newIndex).map((server) => server.id))
  }

  const activeServer = activeDragId
    ? (servers.find((server) => server.id === activeDragId) ?? null)
    : null

  return (
    <nav className="server-rail server-rail--vertical" aria-label={t('dm.servers')}>
      <button
        className={`server-rail__brand${homeActive ? ' is-active' : ''}`}
        type="button"
        title={`Vyrara · ${homeLabel}`}
        aria-label={homeLabel}
        aria-current={homeActive ? 'true' : undefined}
        onClick={onHome}
      >
        <BrandMark size={44} />
      </button>

      <span className="server-rail__divider" aria-hidden="true" />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          cancelDragRef.current = false
          setActiveDragId(null)
        }}
      >
        <div className="server-rail__list" ref={scrollRef}>
          <SortableContext
            items={servers.map((server) => server.id)}
            strategy={verticalListSortingStrategy}
          >
            {servers.map((server) => (
              <ServerRailItem
                key={server.id}
                server={server}
                isActive={server.id === activeServerId}
                canDrag={canDrag}
                transitionDuration={transitionDuration}
                suppressClickRef={suppressClickRef}
                onSelect={onSelect}
              />
            ))}
          </SortableContext>
        </div>
        <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
          {activeServer ? (
            <div
              className={`server-rail__item dnd-overlay-item${activeServer.id === activeServerId ? ' is-active' : ''}`}
              aria-hidden="true"
            >
              {activeServer.icon_url ? (
                <img src={activeServer.icon_url} alt="" draggable={false} />
              ) : (
                <span>{activeServer.name.trim().slice(0, 1).toUpperCase()}</span>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <div className="server-rail__actions">
        <span className="server-rail__divider" aria-hidden="true" />
        {onExplore && (
          <button
            className={`server-rail__explore${exploreActive ? ' is-active' : ''}`}
            type="button"
            title={t('rail.explore')}
            aria-label={t('rail.explore')}
            aria-current={exploreActive ? 'true' : undefined}
            onClick={onExplore}
          >
            <i className="fa-solid fa-compass" aria-hidden="true" />
          </button>
        )}
        <button
          className="server-rail__add"
          type="button"
          title={t('dm.createServer')}
          aria-label={t('dm.createServer')}
          onClick={onAdd}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
