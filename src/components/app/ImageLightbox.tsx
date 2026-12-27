import { useCallback, useEffect, useRef, useState } from 'react'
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
  const dragOriginRef = useRef<{
    x: number
    y: number
    panX: number
    panY: number
    moved: boolean
  } | null>(null)
  const justDraggedRef = useRef(false)

  const applyZoom = useCallback((updater: (current: number) => number) => {
    setZoom((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +updater(current).toFixed(2)))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }, [])

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setDragging(false)
    setCopied(false)
    dragOriginRef.current = null
    justDraggedRef.current = false
    if (!src) return

    const previousOverflow = document.body.style.overflow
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
        setZoom(1)
        setPan({ x: 0, y: 0 })
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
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

  function finishDrag() {
    if (dragOriginRef.current) {
      if (dragOriginRef.current.moved) {
        justDraggedRef.current = true
      }
      dragOriginRef.current = null
      setDragging(false)
    }
  }

  return createPortal(
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('lightbox.viewer')}
      onClick={() => {
        if (justDraggedRef.current) {
          justDraggedRef.current = false
          return
        }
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
          {zoom > 1 && <small className="lightbox-topbar__hint">{t('lightbox.dragHint')}</small>}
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
            onClick={() => {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }}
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
          if (justDraggedRef.current) {
            justDraggedRef.current = false
            return
          }
          if (event.target === event.currentTarget) onClose()
        }}
        onPointerMove={(event) => {
          const origin = dragOriginRef.current
          if (!origin || zoom <= 1) return
          const dx = event.clientX - origin.x
          const dy = event.clientY - origin.y
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            origin.moved = true
          }
          setPan({ x: origin.panX + dx, y: origin.panY + dy })
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <img
          src={src}
          alt={t('lightbox.chatImage')}
          draggable={false}
          className={`lightbox-image ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.stopPropagation()
            justDraggedRef.current = false
            if (zoom > 1) {
              try {
                event.currentTarget.setPointerCapture(event.pointerId)
              } catch {
                // Pointer capture desteklenmiyorsa yoksayılır.
              }
              dragOriginRef.current = {
                x: event.clientX,
                y: event.clientY,
                panX: pan.x,
                panY: pan.y,
                moved: false,
              }
              setDragging(true)
            }
          }}
          onPointerUp={(event) => {
            try {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
              }
            } catch {
              // Yoksayılır.
            }
            finishDrag()
          }}
          onClick={(event) => {
            event.stopPropagation()
            if (justDraggedRef.current) {
              justDraggedRef.current = false
              return
            }
            if (zoom === 1) {
              applyZoom(() => 1.75)
            } else {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }
          }}
        />
      </div>
    </div>,
    document.body,
  )
}
