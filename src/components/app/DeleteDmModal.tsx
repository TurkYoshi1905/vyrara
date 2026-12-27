import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import type { FriendView } from '@/lib/social'

interface DeleteDmModalProps {
  target: FriendView | null
  messageCount: number
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteDmModal({
  target,
  messageCount,
  busy,
  onCancel,
  onConfirm,
}: DeleteDmModalProps) {
  const { t } = useI18n()
  return (
    <Overlay
      open={Boolean(target)}
      onClose={() => {
        if (!busy) onCancel()
      }}
      labelledBy="delete-dm-title"
      className="settings-modal compact-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('deleteDm.eyebrow')}</span>
          <h2 id="delete-dm-title">{t('deleteDm.title')}</h2>
        </div>
        <button
          className="modal-close"
          type="button"
          aria-label={t('common.close')}
          disabled={busy}
          onClick={onCancel}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      {target && (
        <div className="compact-modal__body">
          <div className="delete-dm-preview">
            <Avatar
              src={target.avatar_url}
              name={target.display_name}
              status={target.status}
              showStatus
              size={40}
            />
            <div className="delete-dm-preview__meta">
              <strong>{target.display_name}</strong>
              <small>
                @{target.username} ·{' '}
                {t('deleteDm.messagesCount').replace('{n}', String(messageCount))}
              </small>
            </div>
          </div>

          <p className="compact-modal__text">{t('deleteDm.lead')}</p>

          <div className="compact-modal__actions">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={busy}
              onClick={onCancel}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={busy}
              onClick={onConfirm}
            >
              {busy ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                  {t('common.deleting')}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-trash-can" aria-hidden="true" />{' '}
                  {t('deleteDm.confirmDelete')}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </Overlay>
  )
}
