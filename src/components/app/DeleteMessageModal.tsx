import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { MessageContent } from '@/components/app/MessageContent'
import { formatMessageDateTime } from '@/lib/format'
import type { MemberStatus } from '@/types/workspace'

export interface DeleteMessageTarget {
  id: string
  content: string
  created_at: string
  authorName: string
  authorAvatar: string | null
  authorStatus: MemberStatus
}

interface DeleteMessageModalProps {
  target: DeleteMessageTarget | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteMessageModal({
  target,
  busy,
  onCancel,
  onConfirm,
}: DeleteMessageModalProps) {
  const { t } = useI18n()
  return (
    <Overlay
      open={target !== null}
      onClose={onCancel}
      labelledBy="delete-message-title"
      className="settings-modal delete-message-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('common.confirmEyebrow')}</span>
          <h2 id="delete-message-title">{t('common.deleteMessage')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onCancel} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="delete-message-modal__body">
        <p className="delete-message-modal__warn">
          {t('deleteMessage.lead')}
        </p>

        {target && (
          <div className="delete-message-modal__preview">
            <Avatar
              className={`message__avatar status-${target.authorStatus}`}
              src={target.authorAvatar}
              name={target.authorName}
              status={target.authorStatus}
              showStatus
              size={38}
            />
            <div className="delete-message-modal__preview-body">
              <div className="delete-message-modal__preview-meta">
                <strong>{target.authorName}</strong>
                <time dateTime={target.created_at}>
                  {formatMessageDateTime(target.created_at)}
                </time>
              </div>
              <div className="delete-message-modal__preview-text">
                <MessageContent content={target.content} />
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="delete-message-modal__actions">
        <button className="btn btn--ghost" type="button" onClick={onCancel} disabled={busy}>
          <i className="fa-solid fa-xmark" aria-hidden="true" /> {t('common.no')}
        </button>
        <button
          className="btn btn--danger"
          type="button"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
              {t('common.deleting')}
            </>
          ) : (
            <>
              <i className="fa-solid fa-trash-can" aria-hidden="true" /> {t('common.yesDelete')}
            </>
          )}
        </button>
      </footer>
    </Overlay>
  )
}
