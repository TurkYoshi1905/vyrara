import { useEffect } from 'react'

export interface MessageContextTarget {
  id: string
  content: string
  own: boolean
  /** Anchored emoji seçicinin konumlanacağı mesaj kutusu. */
  anchorRect?: { top: number; bottom: number; left: number; right: number; width: number }
}

interface MessageActionSheetProps {
  target: MessageContextTarget | null
  onClose: () => void
  onEdit: (target: MessageContextTarget) => void
  onDelete: (target: MessageContextTarget) => void
  onCopy: (content: string) => void
  onReact?: (target: MessageContextTarget) => void
}

export function MessageActionSheet({
  target,
  onClose,
  onEdit,
  onDelete,
  onCopy,
  onReact,
}: MessageActionSheetProps) {
  useEffect(() => {
    if (!target) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [target, onClose])

  if (!target) return null

  return (
    <div
      className="msg-sheet-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="msg-sheet"
        role="menu"
        aria-label="Mesaj işlemleri"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="msg-sheet__handle" aria-hidden="true" />
        {onReact && (
          <button
            className="msg-sheet__item"
            type="button"
            role="menuitem"
            onClick={() => {
              onReact(target)
              onClose()
            }}
          >
            <i className="fa-regular fa-face-smile" aria-hidden="true" />
            <span>Tepki Ver</span>
          </button>
        )}
        {target.own && (
          <button
            className="msg-sheet__item"
            type="button"
            role="menuitem"
            onClick={() => {
              onEdit(target)
              onClose()
            }}
          >
            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
            <span>Mesajı Düzenle</span>
          </button>
        )}
        <button
          className="msg-sheet__item"
          type="button"
          role="menuitem"
          onClick={() => {
            onCopy(target.content)
            onClose()
          }}
        >
          <i className="fa-regular fa-copy" aria-hidden="true" />
          <span>Metni Kopyala</span>
        </button>
        {target.own && (
          <button
            className="msg-sheet__item is-danger"
            type="button"
            role="menuitem"
            onClick={() => {
              onDelete(target)
              onClose()
            }}
          >
            <i className="fa-solid fa-trash-can" aria-hidden="true" />
            <span>Mesajı Sil</span>
          </button>
        )}
      </div>
    </div>
  )
}
