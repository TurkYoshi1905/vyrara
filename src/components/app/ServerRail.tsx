import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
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

const ITEM_GAP = 10
const DRAG_THRESHOLD = 8
const TOUCH_HOLD_MS = 240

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

  const listRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    pointerId: number
    fromIndex: number
    startY: number
    active: boolean
    hoverIndex: number
    stride: number
    holdTimer: number | null
    cleanup: () => void
  } | null>(null)
  const suppressClickRef = useRef(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  useEffect(() => {
    return () => {
      if (dragRef.current) {
        if (dragRef.current.holdTimer !== null) window.clearTimeout(dragRef.current.holdTimer)
        dragRef.current.cleanup()
        dragRef.current = null
      }
    }
  }, [])

  function measureStride(): number {
    const list = listRef.current
    const first = list?.querySelector<HTMLElement>('[data-rail-item]')
    if (!first) return 54
    return first.getBoundingClientRect().height + ITEM_GAP
  }

  function indexAtY(clientY: number): number {
    const list = listRef.current
    const items = list ? Array.from(list.querySelectorAll<HTMLElement>('[data-rail-item]')) : []
    for (let i = 0; i < items.length; i++) {
      const rect = items[i].getBoundingClientRect()
      if (clientY < rect.top + rect.height / 2) return i
    }
    return Math.max(0, items.length - 1)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>, index: number) {
    if (!onReorderServers || dragRef.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return

    const drag = {
      pointerId: event.pointerId,
      fromIndex: index,
      startY: event.clientY,
      active: false,
      hoverIndex: index,
      stride: measureStride(),
      holdTimer: null as number | null,
      cleanup: () => undefined,
    }
    dragRef.current = drag

    const activate = () => {
      if (dragRef.current !== drag || drag.active) return
      drag.active = true
      drag.hoverIndex = index
      setDragIndex(index)
      setHoverIndex(index)
    }

    const onMove = (moveEvent: PointerEvent) => {
      if (dragRef.current !== drag || moveEvent.pointerId !== drag.pointerId) return
      const deltaY = moveEvent.clientY - drag.startY
      if (!drag.active) {
        if (event.pointerType === 'mouse' && Math.abs(deltaY) > DRAG_THRESHOLD) activate()
        else return
      }
      moveEvent.preventDefault()
      const target = indexAtY(moveEvent.clientY)
      if (target !== drag.hoverIndex) {
        drag.hoverIndex = target
        setHoverIndex(target)
      }
    }

    const finish = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      if (drag.holdTimer !== null) window.clearTimeout(drag.holdTimer)
      if (dragRef.current === drag) dragRef.current = null
      if (drag.active) {
        suppressClickRef.current = true
        const from = drag.fromIndex
        const to = drag.hoverIndex
        setDragIndex(null)
        setHoverIndex(null)
        if (from !== to) {
          const ids = servers.map((server) => server.id)
          const [moved] = ids.splice(from, 1)
          ids.splice(to, 0, moved)
          void onReorderServers(ids)
        }
      } else {
        setDragIndex(null)
        setHoverIndex(null)
      }
    }

    drag.cleanup = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }

    if (event.pointerType !== 'mouse') {
      drag.holdTimer = window.setTimeout(activate, TOUCH_HOLD_MS)
    }
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }

  function itemStyle(index: number): CSSProperties | undefined {
    if (dragIndex === null || hoverIndex === null) return undefined
    const stride = dragRef.current?.stride ?? 54
    if (index === dragIndex) {
      return {
        transform: `translateY(${(hoverIndex - dragIndex) * stride}px)`,
        touchAction: 'none',
      }
    }
    if (dragIndex < hoverIndex && index > dragIndex && index <= hoverIndex) {
      return { transform: `translateY(${-stride}px)` }
    }
    if (dragIndex > hoverIndex && index < dragIndex && index >= hoverIndex) {
      return { transform: `translateY(${stride}px)` }
    }
    return undefined
  }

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

      <div className="server-rail__list" ref={listRef}>
        {servers.map((server, index) => (
          <button
            key={server.id}
            data-rail-item
            className={`server-rail__item${server.id === activeServerId ? ' is-active' : ''}${dragIndex === index ? ' is-dragging' : ''}`}
            style={itemStyle(index)}
            type="button"
            title={server.description ?? server.name}
            aria-label={server.name}
            aria-current={server.id === activeServerId ? 'true' : undefined}
            onClick={(event) => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false
                event.preventDefault()
                return
              }
              onSelect(server.id)
            }}
            onPointerDown={(event) => handlePointerDown(event, index)}
          >
            {server.icon_url ? (
              <img src={server.icon_url} alt="" draggable={false} />
            ) : (
              <span>{server.name.trim().slice(0, 1).toUpperCase()}</span>
            )}
          </button>
        ))}
      </div>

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
