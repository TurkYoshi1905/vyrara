import { Overlay } from '@/components/ui/Overlay'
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
          <span className="auth-eyebrow">// YÜKLEME SINIRI</span>
          <h2 id="file-limit-title">Dosya boyutu 10 MB sınırını aşıyor</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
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
                Seçilen boyut: <strong>{info ? formatBytes(info.fileSize) : '—'}</strong> · Maksimum
                sınır: <strong>10.00 MB</strong>
              </small>
            </div>
          </div>
          <div className="file-limit__bar" aria-hidden="true">
            <span style={{ width: `${ratio}%` }} />
          </div>
        </div>

        <p className="modal-lead">
          Hızlı ve kararlı sohbet deneyimi için tek seferde en fazla <strong>10 MB</strong> dosya
          veya görsel paylaşabilirsin. Dosyayı sıkıştırıp ya da daha küçük bir sürümünü seçip tekrar
          deneyebilirsin.
        </p>

        <div className="modal-actions">
          <button className="btn btn--primary" type="button" onClick={onClose}>
            <i className="fa-solid fa-check" aria-hidden="true" /> Anladım
          </button>
        </div>
      </div>
    </Overlay>
  )
}
