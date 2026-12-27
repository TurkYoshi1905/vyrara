import { useEffect } from 'react'
import { useI18n } from '@/hooks/useI18n'
import { Twemoji } from '@/components/ui/Twemoji'
import { QUICK_REACTION_EMOJIS } from '@/components/app/MessageReactions'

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
  onQuickReact?: (target: MessageContextTarget, emoji: string) => void
  onReport?: (target: MessageContextTarget) => void
}

export function MessageActionSheet({
  target,
  onClose,
  onEdit,
  onDelete,
  onCopy,
  onReact,
  onQuickReact,
  onReport,
}: MessageActionSheetProps) {
  const { t } = useI18n()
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
        aria-label={t('common.messageActions')}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="msg-sheet__handle" aria-hidden="true" />
        {onQuickReact && (
          <div className="msg-sheet__reactions" role="toolbar" aria-label={t('reactions.quick')}>
            {QUICK_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="msg-sheet__reaction-btn"
                aria-label={t('reactions.addReaction').replace('{emoji}', emoji)}
                onClick={() => {
                  onQuickReact(target, emoji)
                  onClose()
                }}
              >
                <Twemoji emoji={emoji} size={24} />
              </button>
            ))}
          </div>
        )}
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
            <span>{t('sheet.react')}</span>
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
            <span>{t('common.editMessage')}</span>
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
          <span>{t('common.copyText')}</span>
        </button>
        {!target.own && onReport && (
          <button
            className="msg-sheet__item"
            type="button"
            role="menuitem"
            onClick={() => {
              onReport(target)
              onClose()
            }}
          >
            <i className="fa-solid fa-flag" aria-hidden="true" />
            <span>{t('report.action')}</span>
          </button>
        )}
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
            <span>{t('common.deleteMessage')}</span>
          </button>
        )}
      </div>
    </div>
  )
}
