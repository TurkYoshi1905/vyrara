import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { formatBytes, MAX_CHAT_FILE_BYTES } from '@/lib/chat-upload'

export interface FileLimitInfo {
  fileName: string
  fileSize: number
}

interface FileLimitModalProps {
  info: FileLimitInfo | null
  onClose: () => void
}

export function FileLimitModal({ info, onClose }: FileLimitModalProps) {
  const { t } = useI18n()
  const ratio = info ? Math.min(100, Math.round((info.fileSize / MAX_CHAT_FILE_BYTES) * 100)) : 0

  return (
    <Overlay
      open={info !== null}
      onClose={onClose}
      labelledBy="file-limit-title"
      className="small-modal file-limit-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('fileLimit.eyebrow')}</span>
          <h2 id="file-limit-title">{t('fileLimit.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="modal-body">
        <div className="file-limit__card">
          <div className="file-limit__row">
            <i className="fa-solid fa-file-circle-exclamation" aria-hidden="true" />
            <div className="file-limit__meta">
              <strong>{info?.fileName}</strong>
              <small>
                {t('fileLimit.selectedSize')}:{' '}
                <strong>{info ? formatBytes(info.fileSize) : '—'}</strong> ·{' '}
                {t('fileLimit.maxLimit')}: <strong>10.00 MB</strong>
              </small>
            </div>
          </div>
          <div className="file-limit__bar" aria-hidden="true">
            <span style={{ width: `${ratio}%` }} />
          </div>
        </div>

        <p className="modal-lead">
          {t('fileLimit.leadBefore')} <strong>10 MB</strong> {t('fileLimit.leadAfter')}
        </p>

        <div className="modal-actions">
          <button className="btn btn--primary" type="button" onClick={onClose}>
            <i className="fa-solid fa-check" aria-hidden="true" /> {t('serverLimit.action')}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
