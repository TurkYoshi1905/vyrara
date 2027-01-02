import { useEffect, useId, useState } from 'react'
import { DownloadConfirmModal } from '@/components/app/DownloadConfirmModal'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'

export const CODE_FILE_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'ts', 'tsx', 'js', 'jsx', 'css', 'html', 'sql', 'py', 'rs', 'java', 'c', 'cpp', 'sh', 'yml', 'yaml', 'xml', 'log',
])

const PREVIEW_LIMIT = 800
const FULL_LIMIT = 1_000_000

function extensionOf(name: string): string {
  const match = name.match(/\.([a-z0-9]{1,10})$/i)
  return match ? match[1].toLowerCase() : ''
}

interface CodeFileCardProps {
  url: string
  fileName: string
  sizeLabel?: string
}

export function CodeFileCard({ url, fileName, sizeLabel }: CodeFileCardProps) {
  const { t } = useI18n()
  const titleId = useId()
  const [preview, setPreview] = useState<string | null>(null)
  const [previewFailed, setPreviewFailed] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fullText, setFullText] = useState<string | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [copied, setCopied] = useState(false)
  const lang = extensionOf(fileName).toUpperCase() || 'TEXT'

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error(String(response.status))
        const text = await response.text()
        setPreview(text.slice(0, PREVIEW_LIMIT))
        setFullText(text.slice(0, FULL_LIMIT))
        setTruncated(text.length > FULL_LIMIT)
      } catch {
        if (!controller.signal.aborted) setPreviewFailed(true)
      }
    })()
    return () => controller.abort()
  }, [url])

  async function handleCopy() {
    if (fullText === null) return
    try {
      await navigator.clipboard.writeText(fullText)
    } catch {
      const area = document.createElement('textarea')
      area.value = fullText
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <>
      <div className="code-file-card">
        <span className="message-file-card__icon">
          <i className="fa-solid fa-file-code" aria-hidden="true" />
        </span>
        <div className="message-file-card__meta">
          <strong title={fileName}>{fileName}</strong>
          <small>
            {lang}
            {sizeLabel ? ` · ${sizeLabel}` : ''}
          </small>
        </div>
        {preview !== null && <pre className="code-file-card__preview">{preview}</pre>}
        {preview === null && !previewFailed && (
          <p className="code-file-card__unavailable">{t('media.loading')}</p>
        )}
        {previewFailed && <p className="code-file-card__unavailable">{t('media.previewUnavailable')}</p>}
        <div className="code-file-card__actions">
          <button type="button" className="btn btn--ghost" onClick={() => setModalOpen(true)}>
            {t('media.viewFull')}
          </button>
          <button
            type="button"
            className="btn btn--ghost message-file-card__dl"
            onClick={() => setConfirmOpen(true)}
          >
            <i className="fa-solid fa-download" aria-hidden="true" /> {t('common.download')}
          </button>
        </div>
      </div>

      <Overlay
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        labelledBy={titleId}
        className="code-file-modal__panel"
      >
        <div className="code-file-modal">
          <div className="code-file-modal__head">
            <div>
              <h3 id={titleId} title={fileName}>
                {fileName}
              </h3>
              <small>{lang}</small>
            </div>
            <div className="code-file-modal__tools">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={fullText === null}
                onClick={() => void handleCopy()}
              >
                {copied ? t('media.copied') : t('media.copy')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmOpen(true)}>
                <i className="fa-solid fa-download" aria-hidden="true" /> {t('common.download')}
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={t('common.close')}
                onClick={() => setModalOpen(false)}
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
          </div>
          {fullText === null && !previewFailed ? (
            <p className="code-file-modal__loading">{t('media.loading')}</p>
          ) : (
            <pre className="code-file-modal__code">
              {(() => {
                const lines = (fullText ?? '').split('\n')
                if (lines.length > 3000) return <code>{fullText ?? ''}</code>
                return (
                  <code>
                    {lines.map((line, index) => (
                      <span className="code-line" key={index}>
                        <span className="code-line__no" aria-hidden="true">
                          {index + 1}
                        </span>
                        {line || ' '}
                      </span>
                    ))}
                  </code>
                )
              })()}
            </pre>
          )}
          {truncated && <p className="code-file-modal__note">{t('media.truncated')}</p>}
        </div>
      </Overlay>

      <DownloadConfirmModal
        open={confirmOpen}
        url={url}
        fileName={fileName}
        sizeLabel={sizeLabel}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  )
}
