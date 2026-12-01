import { useEffect, useMemo, useState } from 'react'
import { extractUniqueUrls, fetchLinkPreview, splitMessageLinks } from '@/lib/links'
import type { LinkPreviewData } from '@/lib/links'

function LinkPreviewCard({ url }: { url: string }) {
  const [preview, setPreview] = useState<LinkPreviewData | null>(null)
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    let active = true
    setImageFailed(false)
    void fetchLinkPreview(url).then((data) => {
      if (active) setPreview(data)
    })
    return () => {
      active = false
    }
  }, [url])

  const hostname = useMemo(() => {
    if (preview?.hostname) return preview.hostname
    try {
      return new URL(url).hostname.replace(/^www\./, '')
    } catch {
      return 'link'
    }
  }, [preview?.hostname, url])

  return (
    <a className="link-preview" href={url} target="_blank" rel="noopener noreferrer">
      {preview?.image && !imageFailed && (
        <img
          className="link-preview__image"
          src={preview.image}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      )}
      <div className="link-preview__body">
        <span className="link-preview__host">{hostname}</span>
        <strong className="link-preview__title">{preview?.title ?? hostname}</strong>
        {preview?.description && (
          <span className="link-preview__desc">{preview.description}</span>
        )}
      </div>
    </a>
  )
}

export function MessageContent({ content }: { content: string }) {
  const segments = useMemo(() => splitMessageLinks(content), [content])
  const urls = useMemo(() => extractUniqueUrls(content), [content])

  return (
    <>
      <p>
        {segments.map((segment, index) =>
          segment.type === 'link' ? (
            <a
              key={`${segment.url}-${index}`}
              className="message-link"
              href={segment.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {segment.label}
            </a>
          ) : (
            <span key={index}>{segment.value}</span>
          ),
        )}
      </p>
      {urls.map((url) => (
        <LinkPreviewCard key={url} url={url} />
      ))}
    </>
  )
}
