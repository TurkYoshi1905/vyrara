import { useId } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { downloadMedia } from '@/lib/download-media'

interface DownloadConfirmModalProps {
  open: boolean
  url: string
  fileName: string
  sizeLabel?: string
  onClose: () => void
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function extensionOf(name: string): string {
  const match = name.match(/\.([a-z0-9]{1,10})$/i)
  return match ? match[1].toUpperCase() : ''
}

/** İndirme öncesi ortak uyarı/onay modalı. */
export function DownloadConfirmModal({
  open,
  url,
  fileName,
  sizeLabel,
  onClose,
}: DownloadConfirmModalProps) {
  const { t } = useI18n()
  const titleId = useId()
  const host = hostnameOf(url)
  const ext = extensionOf(fileName)

  return (
    <Overlay open={open} onClose={onClose} labelledBy={titleId} className="download-confirm__panel">
      <div className="download-confirm">
        <div className="download-confirm__head">
          <h3 id={titleId}>{t('downloadConfirm.title')}</h3>
          <button type="button" className="icon-button" aria-label={t('common.close')} onClick={onClose}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <p className="download-confirm__file" title={fileName}>
          {fileName}
        </p>
        <dl className="download-confirm__meta">
          {ext && (
            <div>
              <dt>{t('downloadConfirm.type')}</dt>
              <dd>{ext}</dd>
            </div>
          )}
          {sizeLabel && (
            <div>
              <dt>{t('downloadConfirm.size')}</dt>
              <dd>{sizeLabel}</dd>
            </div>
          )}
          {host && (
            <div>
              <dt>{t('downloadConfirm.source')}</dt>
              <dd>{host}</dd>
            </div>
          )}
        </dl>
        <p className="download-confirm__note">{t('downloadConfirm.note')}</p>
        <div className="download-confirm__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              void downloadMedia(url, fileName, sizeLabel)
              onClose()
            }}
          >
            <i className="fa-solid fa-download" aria-hidden="true" /> {t('downloadConfirm.download')}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
