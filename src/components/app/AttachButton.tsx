import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/hooks/useI18n'

interface AttachButtonProps {
  disabled?: boolean
  uploading?: boolean
  /** Resim seçiciyi açar (mobilde galeri/resim seçici). */
  onPickImage: () => void
  /** Dosya yöneticisini açar (mobilde Dosyalarım / Google Files). */
  onPickFile: () => void
}

/** Composer ataç butonu: üstünde ikonlu "Resim Yükle / Dosya Yükle" menüsü açılır. */
export function AttachButton({ disabled, uploading, onPickImage, onPickFile }: AttachButtonProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className="attach-menu-wrap" ref={wrapRef}>
      <button
        className="composer__tool"
        type="button"
        title={t('common.attachFileHint')}
        aria-label={t('common.attachFile')}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled || uploading}
        onClick={() => setOpen((value) => !value)}
      >
        <i
          className={uploading ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-paperclip'}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="attach-menu" role="menu" aria-label={t('common.attachFile')}>
          <button
            className="attach-menu__item"
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onPickImage()
            }}
          >
            <i className="fa-regular fa-image" aria-hidden="true" />
            <span>{t('common.uploadImage')}</span>
          </button>
          <button
            className="attach-menu__item"
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onPickFile()
            }}
          >
            <i className="fa-solid fa-file-arrow-up" aria-hidden="true" />
            <span>{t('common.uploadFile')}</span>
          </button>
        </div>
      )}
    </div>
  )
}
