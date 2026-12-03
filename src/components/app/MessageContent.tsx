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

const MENTION_TOKEN_REGEX = /(@[a-z0-9_]{3,20})/gi

function renderTextWithMentions(
  text: string,
  keyPrefix: string,
  onMentionClick?: (username: string) => void,
) {
  const parts = text.split(MENTION_TOKEN_REGEX)
  return parts.map((part, idx) => {
    if (/^@[a-z0-9_]{3,20}$/i.test(part)) {
      const handle = part.slice(1).toLowerCase()
      return onMentionClick ? (
        <button
          key={`${keyPrefix}-m-${idx}`}
          type="button"
          className="message-mention"
          onClick={() => onMentionClick(handle)}
        >
          {part}
        </button>
      ) : (
        <span key={`${keyPrefix}-m-${idx}`} className="message-mention">
          {part}
        </span>
      )
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>
  })
}

export function MessageContent({
  content,
  onMentionClick,
}: {
  content: string
  onMentionClick?: (username: string) => void
}) {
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
            <span key={index}>
              {renderTextWithMentions(segment.value, String(index), onMentionClick)}
            </span>
          ),
        )}
      </p>
      {urls.map((url) => (
        <LinkPreviewCard key={url} url={url} />
      ))}
    </>
  )
}
