import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '@/components/ui/Avatar'
import { useI18n } from '@/hooks/useI18n'
import { downloadMedia } from '@/lib/download-media'
import { formatMessageDateTime } from '@/lib/format'

export interface LightboxMediaMeta {
  authorName?: string | null
  authorUsername?: string | null
  authorAvatar?: string | null
  createdAt?: string | null
  onAuthorClick?: () => void
}

interface ImageLightboxProps {
  src: string | null
  meta?: LightboxMediaMeta
  onClose: () => void
}

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3.5

export function ImageLightbox({ src, meta, onClose }: ImageLightboxProps) {
  const { t } = useI18n()
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [copied, setCopied] = useState(false)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const dragOriginRef = useRef<{
    x: number
    y: number
    panX: number
    panY: number
    moved: boolean
    startTime: number
    onImage: boolean
  } | null>(null)
  const justDraggedRef = useRef(false)
  const zoomRef = useRef(1)
  const panRef = useRef({ x: 0, y: 0 })
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{
    startDistance: number
    startZoom: number
    startPanX: number
    startPanY: number
    startMidX: number
    startMidY: number
    moved: boolean
  } | null>(null)
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null)
  const tapTimerRef = useRef<number | null>(null)
  const suppressClickRef = useRef(false)
  const [isTouch] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0),
  )

  // Pan sınırları: zoom>1 iken görsel taşması kadar kaydırma; zoom<=1 iken pan sıfır.
  // offsetWidth/offsetHeight CSS transform ölçeğinden etkilenmediği için hızlı pinch sırasında doğru taban boyut verir.
  const clampPan = useCallback((next: { x: number; y: number }, targetZoom: number) => {
    if (targetZoom <= 1) return { x: 0, y: 0 }
    const stage = stageRef.current
    const img = imgRef.current
    if (!stage || !img) return next
    const stageRect = stage.getBoundingClientRect()
    const baseWidth = img.offsetWidth
    const baseHeight = img.offsetHeight
    if (baseWidth <= 0 || baseHeight <= 0) return next
    const maxX = Math.max(0, (baseWidth * targetZoom - stageRect.width) / 2)
    const maxY = Math.max(0, (baseHeight * targetZoom - stageRect.height) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    }
  }, [])

  function updatePan(next: { x: number; y: number }, targetZoom: number = zoomRef.current) {
    const clamped = clampPan(next, targetZoom)
    panRef.current = clamped
    setPan(clamped)
    return clamped
  }

  function resetView() {
    zoomRef.current = 1
    panRef.current = { x: 0, y: 0 }
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const applyZoom = useCallback(
    (updater: (current: number) => number) => {
      setZoom((current) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +updater(current).toFixed(2)))
        zoomRef.current = next
        if (next <= 1) {
          panRef.current = { x: 0, y: 0 }
          setPan({ x: 0, y: 0 })
        } else {
          const clamped = clampPan(panRef.current, next)
          panRef.current = clamped
          setPan(clamped)
        }
        return next
      })
    },
    [clampPan],
  )

  function clearTapTimer() {
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current)
      tapTimerRef.current = null
    }
  }

  // Tek dokunma eski davranışı (1->%175, yakında->sığdır) korur; çift dokunma 300ms içinde %100 <-> %200 geçişi yapar.
  function handleTap(clientX: number, clientY: number) {
    const now = Date.now()
    const last = lastTapRef.current
    const isDoubleTap =
      !!last && now - last.time <= 300 && Math.hypot(clientX - last.x, clientY - last.y) < 40
    if (isDoubleTap) {
      clearTapTimer()
      lastTapRef.current = null
      suppressClickRef.current = true
      if (zoomRef.current <= 1) {
        // Dokunulan nokta parmağın altında kalsın: merkezden uzaklığı kadar ters pan.
        const stageRect = stageRef.current?.getBoundingClientRect()
        const centerX = stageRect ? stageRect.left + stageRect.width / 2 : clientX
        const centerY = stageRect ? stageRect.top + stageRect.height / 2 : clientY
        const focalPan = clampPan(
          { x: -(clientX - centerX), y: -(clientY - centerY) },
          2,
        )
        zoomRef.current = 2
        panRef.current = focalPan
        setZoom(2)
        setPan(focalPan)
      } else {
        resetView()
      }
      return
    }
    lastTapRef.current = { time: now, x: clientX, y: clientY }
    clearTapTimer()
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null
      lastTapRef.current = null
      if (zoomRef.current === 1) {
        applyZoom(() => 1.75)
      } else {
        resetView()
      }
    }, 300)
  }

  function startPinch(pointers: Array<{ x: number; y: number }>) {
    const [a, b] = pointers
    if (!a || !b) return
    pinchRef.current = {
      startDistance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      startZoom: zoomRef.current,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      startMidX: (a.x + b.x) / 2,
      startMidY: (a.y + b.y) / 2,
      moved: false,
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointersRef.current.size === 1) {
      suppressClickRef.current = false
      justDraggedRef.current = false
      dragOriginRef.current = {
        x: event.clientX,
        y: event.clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
        moved: false,
        startTime: Date.now(),
        onImage: imgRef.current !== null && event.target === imgRef.current,
      }
      if (zoomRef.current > 1) {
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Pointer capture desteklenmiyorsa yoksayılır.
        }
        setDragging(true)
      }
      return
    }
    if (pointersRef.current.size === 2) {
      startPinch([...pointersRef.current.values()])
      dragOriginRef.current = null
      clearTapTimer()
      lastTapRef.current = null
      pointersRef.current.forEach((_pointer, pointerId) => {
        try {
          event.currentTarget.setPointerCapture(pointerId)
        } catch {
          // Yoksayılır.
        }
      })
      setDragging(true)
      event.preventDefault()
    }
    // 3+ parmak: pinch ilk iki parmakla sürer, ek parmaklar cache'de tutulur ama hesaba katılmaz.
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const pointers = [...pointersRef.current.values()]
    if (pointers.length >= 2) {
      if (!pinchRef.current) {
        startPinch(pointers)
        return
      }
      const pinch = pinchRef.current
      const [a, b] = pointers
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const midX = (a.x + b.x) / 2
      const midY = (a.y + b.y) / 2
      if (
        Math.abs(distance - pinch.startDistance) > 4 ||
        Math.abs(midX - pinch.startMidX) > 4 ||
        Math.abs(midY - pinch.startMidY) > 4
      ) {
        pinch.moved = true
        justDraggedRef.current = true
        suppressClickRef.current = true
      }
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, +(pinch.startZoom * (distance / pinch.startDistance)).toFixed(2)),
      )
      const stageRect = stageRef.current?.getBoundingClientRect()
      const centerX = stageRect ? stageRect.left + stageRect.width / 2 : midX
      const centerY = stageRect ? stageRect.top + stageRect.height / 2 : midY
      const ratio = pinch.startZoom > 0 ? nextZoom / pinch.startZoom : 0
      const rawPan = {
        x: midX - centerX - ratio * (pinch.startMidX - centerX - pinch.startPanX),
        y: midY - centerY - ratio * (pinch.startMidY - centerY - pinch.startPanY),
      }
      zoomRef.current = nextZoom
      setZoom(nextZoom)
      updatePan(rawPan, nextZoom)
      return
    }
    const origin = dragOriginRef.current
    if (!origin) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      origin.moved = true
    }
    if (origin.moved) {
      justDraggedRef.current = true
    }
    if (zoomRef.current <= 1) return
    updatePan({ x: origin.panX + dx, y: origin.panY + dy })
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return
    const pinchMoved = pinchRef.current?.moved ?? false
    pointersRef.current.delete(event.pointerId)
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // Yoksayılır.
    }
    if (pointersRef.current.size >= 2) {
      startPinch([...pointersRef.current.values()].slice(0, 2))
      if (pinchRef.current) pinchRef.current.moved = pinchMoved
      return
    }
    if (pointersRef.current.size === 1) {
      // Pinch'ten tek parmak pan'a sıçramasız geçiş.
      const [remaining] = [...pointersRef.current.values()]
      dragOriginRef.current = {
        x: remaining.x,
        y: remaining.y,
        panX: panRef.current.x,
        panY: panRef.current.y,
        moved: pinchMoved,
        startTime: Date.now(),
        onImage: false,
      }
      pinchRef.current = null
      if (pinchMoved) {
        justDraggedRef.current = true
        suppressClickRef.current = true
      }
      return
    }
    pinchRef.current = null
    const origin = dragOriginRef.current
    dragOriginRef.current = null
    setDragging(false)
    if (pinchMoved || origin?.moved) {
      justDraggedRef.current = true
      suppressClickRef.current = true
    }
    const isTap =
      !!origin &&
      origin.onImage &&
      !origin.moved &&
      !pinchMoved &&
      event.type === 'pointerup' &&
      Date.now() - origin.startTime < 500
    if (isTap) {
      handleTap(event.clientX, event.clientY)
    }
  }

  useEffect(() => {
    zoomRef.current = 1
    panRef.current = { x: 0, y: 0 }
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setDragging(false)
    setCopied(false)
    dragOriginRef.current = null
    justDraggedRef.current = false
    if (!src) return

    const previousOverflow = document.body.style.overflow
    const livePointers = pointersRef.current
    document.body.style.overflow = 'hidden'

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === '+' || event.key === '=') {
        applyZoom((z) => z + 0.25)
      }
      if (event.key === '-') {
        applyZoom((z) => z - 0.25)
      }
      if (event.key === '0') {
        resetView()
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
      clearTapTimer()
      livePointers.clear()
      pinchRef.current = null
      lastTapRef.current = null
      suppressClickRef.current = false
    }
  }, [src, onClose, applyZoom])

  // Passive: false ile bağlanan yerel wheel dinleyicisi (konsoldaki passive hatasını önler).
  useEffect(() => {
    const el = stageRef.current
    if (!el || !src) return
    function handleWheel(event: WheelEvent) {
      event.preventDefault()
      const delta = event.deltaY < 0 ? 0.2 : -0.2
      applyZoom((z) => z + delta)
    }
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [src, applyZoom])

  if (!src) return null

  const fileLabel = (() => {
    try {
      const pathPart = new URL(src).pathname.split('/').pop() || t('lightbox.image')
      return decodeURIComponent(pathPart).slice(0, 48)
    } catch {
      return t('lightbox.image')
    }
  })()

  async function handleCopy() {
    if (!src) return
    try {
      await navigator.clipboard.writeText(src)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Pano erişimi reddedildiyse yoksayılır.
    }
  }

  return createPortal(
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('lightbox.viewer')}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false
          justDraggedRef.current = false
          return
        }
        if (justDraggedRef.current) {
          justDraggedRef.current = false
          return
        }
        // Dışarı tıklama/tap yalnızca sığdırılmış görünümde kapatır.
        if (zoomRef.current > 1) return
        onClose()
      }}
    >
      <header className="lightbox-topbar" onClick={(event) => event.stopPropagation()}>
        <div className="lightbox-topbar__info">
          {meta?.authorName ? (
            <button
              type="button"
              className="lightbox-author"
              onClick={() => {
                if (meta.onAuthorClick) {
                  onClose()
                  meta.onAuthorClick()
                }
              }}
              disabled={!meta.onAuthorClick}
              title={meta.onAuthorClick ? t('dm.viewProfile') : undefined}
            >
              <Avatar
                src={meta.authorAvatar}
                name={meta.authorName}
                size={28}
              />
              <span className="lightbox-author__meta">
                <strong>
                  {meta.authorName}
                  {meta.authorUsername && <small> @{meta.authorUsername}</small>}
                </strong>
                <time>
                  {meta.createdAt ? formatMessageDateTime(meta.createdAt) : fileLabel}
                </time>
              </span>
            </button>
          ) : (
            <>
              <i className="fa-regular fa-image" aria-hidden="true" />
              <span title={fileLabel}>{fileLabel}</span>
            </>
          )}
          {zoom > 1 && (
            <small className="lightbox-topbar__hint">
              {isTouch ? t('lightbox.pinchHint') : t('lightbox.dragHint')}
            </small>
          )}
        </div>

        <div className="lightbox-toolbar">
          <button
            type="button"
            className="lightbox-btn"
            title={t('lightbox.zoomOutAria')}
            aria-label={t('crop.zoomOut')}
            onClick={() => applyZoom((z) => z - 0.25)}
          >
            <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn lightbox-btn--zoom"
            title={t('lightbox.resetView')}
            onClick={() => resetView()}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="lightbox-btn"
            title={t('lightbox.zoomInAria')}
            aria-label={t('crop.zoomIn')}
            onClick={() => applyZoom((z) => z + 0.25)}
          >
            <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
          </button>

          <span className="lightbox-divider" aria-hidden="true" />

          <a
            className="lightbox-btn"
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            title={t('lightbox.openOriginal')}
            aria-label={t('lightbox.openOriginal')}
          >
            <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="lightbox-btn"
            aria-label={t('lightbox.download')}
            onClick={() => {
              if (src) void downloadMedia(src)
            }}
          >
            <i className="fa-solid fa-download" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn"
            title={copied ? t('invite.copied') : t('lightbox.copyLink')}
            aria-label={t('lightbox.copyLink')}
            onClick={() => void handleCopy()}
          >
            <i className={copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-btn is-close"
            title={t('lightbox.closeEsc')}
            aria-label={t('common.close')}
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        ref={stageRef}
        className={`lightbox-stage ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
        onClick={(event) => {
          event.stopPropagation()
          if (suppressClickRef.current) {
            suppressClickRef.current = false
            justDraggedRef.current = false
            return
          }
          if (justDraggedRef.current) {
            justDraggedRef.current = false
            return
          }
          // Dışarı tıklama/tap yalnızca sığdırılmış görünümde kapatır.
          if (event.target === event.currentTarget && zoomRef.current <= 1) onClose()
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
      >
        <img
          ref={imgRef}
          src={src}
          alt={t('lightbox.chatImage')}
          draggable={false}
          className={`lightbox-image ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          onClick={(event) => {
            event.stopPropagation()
            if (suppressClickRef.current) {
              suppressClickRef.current = false
              justDraggedRef.current = false
              return
            }
            if (justDraggedRef.current) {
              justDraggedRef.current = false
              return
            }
            // Tek/çift dokunma pointerup'ta işlendi; tek dokunma zamanlayıcısı bekliyorsa click yoksayılır.
            if (tapTimerRef.current !== null) return
            // Pointer akışı dışında gelen sentetik tıklamalarda eski davranış (fallback).
            if (zoomRef.current === 1) {
              applyZoom(() => 1.75)
            } else {
              resetView()
            }
          }}
        />
      </div>
    </div>,
    document.body,
  )
}
