import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '@/hooks/useI18n'

interface ImageCropModalProps {
  file: File | null
  prefix: 'avatar' | 'banner'
  busy?: boolean
  onCancel: () => void
  onConfirm: (blob: Blob) => void
}

const VIEW_W = 360
const VIEW_H_AVATAR = 320
const VIEW_H_BANNER = 260
const AVATAR_HOLE = 236
const BANNER_HOLE_W = 323
const BANNER_HOLE_H = 114 // ~17:6

export function ImageCropModal({
  file,
  prefix,
  busy = false,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const { t } = useI18n()
  const [src, setSrc] = useState<string | null>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [rendering, setRendering] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const isBanner = prefix === 'banner'
  const viewH = isBanner ? VIEW_H_BANNER : VIEW_H_AVATAR
  const holeW = isBanner ? BANNER_HOLE_W : AVATAR_HOLE
  const holeH = isBanner ? BANNER_HOLE_H : AVATAR_HOLE

  useEffect(() => {
    if (!file) {
      setSrc(null)
      setNatural(null)
      return
    }
    const url = URL.createObjectURL(file)
    setSrc(url)
    setZoom(1)
    setRotation(0)
    setFlipX(false)
    setFlipY(false)
    setOffset({ x: 0, y: 0 })
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  useEffect(() => {
    if (!file) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy && !rendering) onCancel()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [file, busy, rendering, onCancel])

  useEffect(() => {
    const el = stageRef.current
    if (!el || !file) return
    function onWheel(event: WheelEvent) {
      event.preventDefault()
      const delta = event.deltaY < 0 ? 0.1 : -0.1
      setZoom((z) => Math.min(3.5, Math.max(0.6, +(z + delta).toFixed(2))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [file])

  if (!file || !src) return null

  const baseScale = natural ? Math.max(holeW / natural.w, holeH / natural.h) : 1
  const totalScale = baseScale * zoom

  function handleReset() {
    setZoom(1)
    setRotation(0)
    setFlipX(false)
    setFlipY(false)
    setOffset({ x: 0, y: 0 })
  }

  async function handleSave() {
    const image = imgRef.current
    if (!image || !natural || rendering || busy) return
    setRendering(true)
    try {
      const outW = isBanner ? 1360 : 512
      const outH = isBanner ? 480 : 512
      const ratioX = outW / holeW
      const ratioY = outH / holeH

      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error(t('crop.canvasFailed'))

      ctx.fillStyle = '#0B0E12'
      ctx.fillRect(0, 0, outW, outH)

      ctx.save()
      ctx.translate(outW / 2 + offset.x * ratioX, outH / 2 + offset.y * ratioY)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)

      const drawW = natural.w * totalScale * ratioX
      const drawH = natural.h * totalScale * ratioY
      ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH)
      ctx.restore()

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (!result) reject(new Error(t('crop.saveFailed')))
            else resolve(result)
          },
          'image/webp',
          0.88,
        )
      })
      onConfirm(blob)
    } finally {
      setRendering(false)
    }
  }

  return createPortal(
    <div
      className="crop-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isBanner ? t('crop.editBanner') : t('crop.editAvatar')}
      onClick={() => {
        if (!busy && !rendering) onCancel()
      }}
    >
      <div className="crop-modal" onClick={(event) => event.stopPropagation()}>
        <header className="crop-modal__head">
          <div>
            <span className="auth-eyebrow">
              // {isBanner ? t('crop.eyebrowBanner') : t('crop.eyebrowAvatar')}
            </span>
            <h3>{isBanner ? t('crop.subtitle') : t('crop.subtitleAvatar')}</h3>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label={t('common.close')}
            disabled={busy || rendering}
            onClick={onCancel}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>

        <div
          ref={stageRef}
          className={`crop-stage ${dragging ? 'is-dragging' : ''}`}
          style={{ width: VIEW_W, height: viewH }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              // yoksay
            }
            dragRef.current = {
              x: event.clientX,
              y: event.clientY,
              ox: offset.x,
              oy: offset.y,
            }
            setDragging(true)
          }}
          onPointerMove={(event) => {
            if (!dragRef.current) return
            setOffset({
              x: dragRef.current.ox + (event.clientX - dragRef.current.x),
              y: dragRef.current.oy + (event.clientY - dragRef.current.y),
            })
          }}
          onPointerUp={() => {
            dragRef.current = null
            setDragging(false)
          }}
          onPointerCancel={() => {
            dragRef.current = null
            setDragging(false)
          }}
        >
          <img
            ref={imgRef}
            src={src}
            alt={t('crop.preview')}
            draggable={false}
            className="crop-stage__image"
            onLoad={(event) => {
              const img = event.currentTarget
              setNatural({ w: img.naturalWidth, h: img.naturalHeight })
            }}
            style={{
              width: natural ? natural.w * totalScale : 'auto',
              height: natural ? natural.h * totalScale : 'auto',
              transform: `translate(-50%, -50%) translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
            }}
          />

          <div
            className={`crop-mask ${isBanner ? 'crop-mask--banner' : 'crop-mask--circle'}`}
            style={{ width: holeW, height: holeH }}
            aria-hidden="true"
          />
        </div>

        <p className="crop-hint">
          <i className="fa-solid fa-up-down-left-right" aria-hidden="true" /> {t('crop.dragHint')}
        </p>

        <div className="crop-controls">
          <div className="crop-zoom-row">
            <button
              type="button"
              className="crop-icon-btn"
              title={t('crop.zoomOut')}
              aria-label={t('crop.zoomOut')}
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            >
              <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
            </button>
            <input
              type="range"
              min={0.6}
              max={3.5}
              step={0.05}
              value={zoom}
              aria-label={t('crop.zoomLabel')}
              onChange={(event) => setZoom(parseFloat(event.target.value))}
            />
            <button
              type="button"
              className="crop-icon-btn"
              title={t('crop.zoomIn')}
              aria-label={t('crop.zoomIn')}
              onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.15).toFixed(2)))}
            >
              <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
            </button>
          </div>

          <div className="crop-tool-row">
            <button
              type="button"
              className="crop-tool-btn"
              title={t('crop.rotateLeft')}
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
            >
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
              <span>{t('crop.left')}</span>
            </button>
            <button
              type="button"
              className="crop-tool-btn"
              title={t('crop.rotateRight')}
              onClick={() => setRotation((r) => (r + 90) % 360)}
            >
              <i className="fa-solid fa-rotate-right" aria-hidden="true" />
              <span>{t('crop.right')}</span>
            </button>
            <button
              type="button"
              className={`crop-tool-btn ${flipX ? 'is-active' : ''}`}
              title={t('crop.flipHorizontal')}
              onClick={() => setFlipX((v) => !v)}
            >
              <i className="fa-solid fa-left-right" aria-hidden="true" />
              <span>{t('crop.horizontal')}</span>
            </button>
            <button
              type="button"
              className={`crop-tool-btn ${flipY ? 'is-active' : ''}`}
              title={t('crop.flipVertical')}
              onClick={() => setFlipY((v) => !v)}
            >
              <i className="fa-solid fa-up-down" aria-hidden="true" />
              <span>{t('crop.vertical')}</span>
            </button>
            <button
              type="button"
              className="crop-tool-btn"
              title={t('crop.reset')}
              onClick={handleReset}
            >
              <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
              <span>{t('crop.reset')}</span>
            </button>
          </div>
        </div>

        <footer className="crop-modal__foot">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={busy || rendering}
            onClick={onCancel}
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('crop.back')}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={busy || rendering || !natural}
            onClick={() => void handleSave()}
          >
            {busy || rendering ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {t('crop.saving')}
              </>
            ) : (
              <>
                <i className="fa-solid fa-check" aria-hidden="true" /> {t('crop.save')}
              </>
            )}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
