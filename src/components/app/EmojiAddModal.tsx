import { useEffect, useRef, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { createServerEmoji, SERVER_EMOJI_LIMIT } from '@/lib/custom-emojis'
import { errorMessage } from '@/lib/error-message'
import type { CustomEmoji } from '@/types/custom-emoji'
import type { Server } from '@/types/workspace'

interface EmojiAddModalProps {
  file: File
  server: Server
  userId: string
  usedSlots: number
  existingNames: string[]
  onClose: () => void
  onUploaded: (emoji: CustomEmoji) => void
}

const OUTPUT_SIZE = 128
const PREVIEW_SIZE = 96

function sanitizeEmojiName(raw: string): string {
  const base = raw.replace(/\.[^.]+$/, '').toLowerCase()
  const cleaned = base.normalize('NFKD').replace(/[^a-z0-9_]/g, '').replace(/_+/g, '_')
  return cleaned.slice(0, 32)
}

export function EmojiAddModal({
  file,
  server,
  userId,
  usedSlots,
  existingNames,
  onClose,
  onUploaded,
}: EmojiAddModalProps) {
  const { t } = useI18n()
  const [src, setSrc] = useState<string | null>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [holeSize, setHoleSize] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [name, setName] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [rendering, setRendering] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const imgRef = useRef<HTMLImageElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    setNatural(null)
    setZoom(1)
    setRotation(0)
    setFlipX(false)
    setOffset({ x: 0, y: 0 })
    setName(sanitizeEmojiName(file.name) || 'emoji')
    setError(null)
    return () => {
      URL.revokeObjectURL(url)
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
  }, [file])

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      setHoleSize(el.getBoundingClientRect().width)
    })
    observer.observe(el)
    setHoleSize(el.getBoundingClientRect().width)
    return () => observer.disconnect()
  }, [src])

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    function onWheel(event: WheelEvent) {
      event.preventDefault()
      const delta = event.deltaY < 0 ? 0.1 : -0.1
      setZoom((z) => Math.min(3.5, Math.max(0.6, +(z + delta).toFixed(2))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [src])

  const totalScale =
    natural && holeSize > 0 ? Math.max(holeSize / natural.w, holeSize / natural.h) * zoom : 1

  function renderCanvas(size: number): HTMLCanvasElement | null {
    const image = imgRef.current
    if (!image || !natural || holeSize <= 0) return null
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const ratio = size / holeSize
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.save()
    ctx.translate(size / 2 + offset.x * ratio, size / 2 + offset.y * ratio)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.scale(flipX ? -1 : 1, 1)
    const drawW = natural.w * totalScale * ratio
    const drawH = natural.h * totalScale * ratio
    ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH)
    ctx.restore()
    return canvas
  }

  // Canlı önizleme: transform değiştikçe debounce ile 96px canvas blob'u üret.
  useEffect(() => {
    if (!src || !natural || holeSize <= 0) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      const canvas = renderCanvas(PREVIEW_SIZE)
      if (!canvas || cancelled) return
      canvas.toBlob((blob) => {
        if (!blob || cancelled) return
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
        const url = URL.createObjectURL(blob)
        previewUrlRef.current = url
        setPreviewUrl(url)
      }, 'image/png')
    }, 120)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
    // renderCanvas her render'da yeniden tanımlanır; bağımlılıklar transform state'idir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, natural, holeSize, zoom, rotation, flipX, offset])

  function handleReset() {
    setZoom(1)
    setRotation(0)
    setFlipX(false)
    setOffset({ x: 0, y: 0 })
  }

  const cleanName = name.trim().toLowerCase()
  const nameValid = /^[a-z0-9_]{2,32}$/.test(cleanName)
  const nameTaken = nameValid && existingNames.includes(cleanName)
  const slotsLeft = Math.max(0, SERVER_EMOJI_LIMIT - usedSlots)

  async function handleSubmit() {
    if (busy || rendering || !natural) return
    if (!nameValid) {
      setError('Emoji adı 2-32 karakter; küçük harf, rakam ve alt çizgi olabilir.')
      return
    }
    if (nameTaken) {
      setError('Bu emoji adı bu sunucuda zaten kullanılıyor.')
      return
    }
    setRendering(true)
    setError(null)
    try {
      const image = imgRef.current
      if (!image || !natural) throw new Error('Görsel henüz hazır değil.')
      const canvas = renderCanvas(OUTPUT_SIZE)
      if (!canvas) throw new Error('Canvas bağlamı oluşturulamadı.')
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      )
      if (!blob) throw new Error('Emoji görseli oluşturulamadı.')
      if (blob.size > 256 * 1024) {
        throw new Error('Emoji görseli 256 KB sınırını aşıyor. Daha sade bir görsel deneyin.')
      }
      setBusy(true)
      const emoji = await createServerEmoji(server.id, userId, blob, cleanName)
      onUploaded(emoji)
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, 'Emoji yüklenemedi.'))
    } finally {
      setRendering(false)
      setBusy(false)
    }
  }

  const submitting = busy || rendering
  const previewSrc = previewUrl

  return (
    <Overlay
      open
      onClose={() => {
        if (!submitting) onClose()
      }}
      labelledBy="emoji-add-title"
      className="emoji-editor-modal"
    >
      <div className="emoji-editor">
        <div className="emoji-editor__main">
          <div className="emoji-editor__head">
            <button
              type="button"
              className="modal-close"
              aria-label="Kapat"
              disabled={submitting}
              onClick={onClose}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <h2 id="emoji-add-title">{t('emojis.addTitle')}</h2>
            <button
              type="button"
              className="emoji-editor__reset"
              aria-label="Tüm düzenlemeleri sıfırla"
              disabled={submitting}
              onClick={handleReset}
            >
              <i className="fa-solid fa-arrow-rotate-left" aria-hidden="true" />
            </button>
          </div>

          <div
            ref={stageRef}
            className={`emoji-editor__stage ${dragging ? 'is-dragging' : ''}`}
            onPointerDown={(event) => {
              if (event.button !== 0 && event.pointerType === 'mouse') return
              try {
                event.currentTarget.setPointerCapture(event.pointerId)
              } catch {
                // yoksay
              }
              dragRef.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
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
            {src && (
              <img
                ref={imgRef}
                src={src}
                alt="Emoji önizlemesi"
                draggable={false}
                className="emoji-editor__image"
                onLoad={(event) => {
                  const img = event.currentTarget
                  setNatural({ w: img.naturalWidth, h: img.naturalHeight })
                }}
                style={{
                  width: natural ? natural.w * totalScale : 'auto',
                  height: natural ? natural.h * totalScale : 'auto',
                  transform: `translate(-50%, -50%) translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg) scale(${flipX ? -1 : 1}, 1)`,
                }}
              />
            )}
            <div className="emoji-editor__frame" aria-hidden="true" />
          </div>

          <p className="emoji-editor__hint">{t('emojis.dragHint')}</p>

          <div className="emoji-editor__controls">
            <button
              type="button"
              className="emoji-editor__ctl"
              aria-label="90 derece döndür"
              disabled={submitting}
              onClick={() => setRotation((r) => (r + 90) % 360)}
            >
              <i className="fa-solid fa-rotate-right" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`emoji-editor__ctl ${flipX ? 'is-active' : ''}`}
              aria-label="Yatay çevir"
              aria-pressed={flipX}
              disabled={submitting}
              onClick={() => setFlipX((v) => !v)}
            >
              <i className="fa-solid fa-left-right" aria-hidden="true" />
            </button>
            <span className="emoji-editor__zoom">
              <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
              <input
                type="range"
                min={0.6}
                max={3.5}
                step={0.05}
                value={zoom}
                aria-label="Yakınlaştırma oranı"
                disabled={submitting}
                onChange={(event) => setZoom(parseFloat(event.target.value))}
              />
              <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
            </span>
          </div>
        </div>

        <aside className="emoji-editor__side">
          <h3>{t('emojis.preview')}</h3>
          <div className="emoji-editor__previews">
            <div className="emoji-editor__preview-box">
              <span className="emoji-editor__preview-pill">
                {previewSrc ? (
                  <img src={previewSrc} alt="" width={18} height={18} draggable={false} />
                ) : null}
                <span>6</span>
              </span>
            </div>
            <div className="emoji-editor__preview-box">
              {previewSrc ? (
                <img src={previewSrc} alt="Emoji tekil önizleme" width={56} height={56} draggable={false} />
              ) : null}
            </div>
          </div>

          <label className="field emoji-editor__name-field">
            <span className="field__label">
              {t('emojis.name')} <span className="emoji-editor__required">*</span>
            </span>
            <span className="field__control emoji-editor__name-control">
              <input
                value={name}
                maxLength={32}
                autoComplete="off"
                aria-invalid={nameTaken || (!nameValid && cleanName.length > 0)}
                onChange={(event) => setName(event.target.value.toLowerCase())}
              />
              {name && (
                <button
                  type="button"
                  className="emoji-editor__clear"
                  aria-label="Emoji adını temizle"
                  onClick={() => setName('')}
                >
                  <i className="fa-solid fa-circle-xmark" aria-hidden="true" />
                </button>
              )}
            </span>
            {nameTaken ? (
              <span className="field__hint is-error">Bu isim kullanılıyor.</span>
            ) : (
              <span className="field__hint">2-32 karakter · küçük harf, rakam, alt çizgi</span>
            )}
          </label>

          <div className="emoji-editor__target">
            <span className="field__label">
              {t('emojis.target')} <span className="emoji-editor__required">*</span>
            </span>
            <div className="emoji-editor__target-row">
              {server.icon_url ? (
                <img src={server.icon_url} alt="" width={22} height={22} />
              ) : (
                <span className="emoji-editor__target-fallback" aria-hidden="true">
                  {server.name.charAt(0).toUpperCase()}
                </span>
              )}
              <strong>{server.name}</strong>
              <small>{slotsLeft} açık yuva</small>
            </div>
          </div>

          {error && (
            <div className="settings-notice settings-notice--error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn--primary emoji-editor__submit"
            disabled={submitting || !natural || !nameValid || nameTaken || slotsLeft === 0}
            onClick={() => void handleSubmit()}
          >
            {submitting ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Yükleniyor
              </>
            ) : (
              t('emojis.complete')
            )}
          </button>
        </aside>
      </div>
    </Overlay>
  )
}
