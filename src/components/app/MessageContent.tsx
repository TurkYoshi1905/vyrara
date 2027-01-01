import { useEffect, useMemo, useState } from 'react'
import { AudioMessageCard } from '@/components/app/AudioMessageCard'
import { CodeFileCard, CODE_FILE_EXTENSIONS } from '@/components/app/CodeFileCard'
import { DownloadConfirmModal } from '@/components/app/DownloadConfirmModal'
import { ImageLightbox } from '@/components/app/ImageLightbox'
import type { LightboxMediaMeta } from '@/components/app/ImageLightbox'
import { TwemojiText } from '@/components/ui/Twemoji'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { useFavoriteGifs } from '@/lib/favorite-gifs'
import { extractInviteCodes, extractUniqueUrls, fetchLinkPreview, splitMessageLinks } from '@/lib/links'
import { ServerInviteCard } from '@/components/app/ServerInviteCard'
import type { LinkPreviewData } from '@/lib/links'
import { CustomEmojiGlyph } from '@/components/app/MessageReactions'
import type { CustomEmoji } from '@/types/custom-emoji'

const IMAGE_URL_REGEX = /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i
const GIF_URL_REGEX = /\.gif(\?.*)?$/i
const FILE_TOKEN_REGEX = /^\[file:([^|\]]+)\|([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/

function isDirectMediaUrl(url: string): boolean {
  if (IMAGE_URL_REGEX.test(url)) return true
  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes('klipy.com')) return true
  } catch {
    return false
  }
  return false
}

function isGifMediaUrl(url: string): boolean {
  if (GIF_URL_REGEX.test(url)) return true
  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes('klipy.com')) return true
    if (parsed.hostname.includes('tenor.com') || parsed.hostname.includes('giphy.com')) return true
  } catch {
    return false
  }
  return false
}

function fileIconFor(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.pdf')) return 'fa-file-pdf'
  if (/\.(zip|rar|7z|tar|gz)$/.test(lower)) return 'fa-file-zipper'
  if (/\.(mp4|mov|webm|mkv)$/.test(lower)) return 'fa-file-video'
  if (/\.(mp3|wav|ogg|flac|m4a|aac|opus|mpeg)$/.test(lower)) return 'fa-file-audio'
  if (/\.(txt|md|json|ts|tsx|js|css|html|sql)$/.test(lower)) return 'fa-file-code'
  return 'fa-file-lines'
}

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
    return (
      <span key={`${keyPrefix}-t-${idx}`}>
        <TwemojiText text={part} />
      </span>
    )
  })
}

const CUSTOM_TOKEN_REGEX = /(:[a-z0-9_]{2,32}:)/g
const CUSTOM_TOKEN_FULL = /^:([a-z0-9_]{2,32}):$/

function renderTextWithCustom(
  text: string,
  keyPrefix: string,
  customEmojiByName: Map<string, CustomEmoji> | undefined,
  onMentionClick?: (username: string) => void,
) {
  if (!customEmojiByName || customEmojiByName.size === 0) {
    return renderTextWithMentions(text, keyPrefix, onMentionClick)
  }
  const parts = text.split(CUSTOM_TOKEN_REGEX)
  return parts.map((part, idx) => {
    const match = part.match(CUSTOM_TOKEN_FULL)
    const emoji = match ? customEmojiByName.get(match[1]) : undefined
    if (emoji) {
      return <CustomEmojiGlyph key={`${keyPrefix}-c-${idx}`} emoji={emoji} size={20} />
    }
    return (
      <span key={`${keyPrefix}-ct-${idx}`}>
        {renderTextWithMentions(part, `${keyPrefix}-${idx}`, onMentionClick)}
      </span>
    )
  })
}

export function MessageContent({
  content,
  mediaMeta,
  onMentionClick,
  customEmojiByName,
  onServerJoined,
  onGoToServer,
}: {
  content: string
  mediaMeta?: LightboxMediaMeta
  onMentionClick?: (username: string) => void
  customEmojiByName?: Map<string, CustomEmoji>
  onServerJoined?: (serverId: string) => void
  onGoToServer?: (serverId: string) => void
}) {
  const { user } = useAuth()
  const { t } = useI18n()
  const { isFavorite, toggle } = useFavoriteGifs(user?.id)
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [downloadConfirm, setDownloadConfirm] = useState(false)

  const trimmed = content.trim()
  const fileMatch = trimmed.match(FILE_TOKEN_REGEX)
  const segments = useMemo(() => splitMessageLinks(content), [content])
  const urls = useMemo(() => extractUniqueUrls(content), [content])
  const inviteCodes = useMemo(() => extractInviteCodes(content), [content])

  if (fileMatch) {
    const [, fileName, fileSize, fileUrl] = fileMatch
    const ext = fileName.match(/\.([a-z0-9]{1,10})$/i)?.[1]?.toLowerCase() ?? ''
    if (['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'opus', 'mpeg'].includes(ext)) {
      return <AudioMessageCard url={fileUrl} fileName={fileName} sizeLabel={fileSize} />
    }
    if (CODE_FILE_EXTENSIONS.has(ext)) {
      return <CodeFileCard url={fileUrl} fileName={fileName} sizeLabel={fileSize} />
    }
    return (
      <>
        <div className="message-file-card">
          <span className="message-file-card__icon">
            <i className={`fa-solid ${fileIconFor(fileName)}`} aria-hidden="true" />
          </span>
          <div className="message-file-card__meta">
            <strong title={fileName}>{fileName}</strong>
            <small>{fileSize}</small>
          </div>
          <button
            type="button"
            className="btn btn--ghost message-file-card__dl"
            onClick={() => setDownloadConfirm(true)}
          >
            <i className="fa-solid fa-download" aria-hidden="true" /> {t('common.download')}
          </button>
        </div>
        <DownloadConfirmModal
          open={downloadConfirm}
          url={fileUrl}
          fileName={fileName}
          sizeLabel={fileSize}
          onClose={() => setDownloadConfirm(false)}
        />
      </>
    )
  }

  const mediaUrls = urls.filter(isDirectMediaUrl)
  const linkPreviewUrls = urls.filter((url) => !isDirectMediaUrl(url))
  const isOnlySingleMedia = mediaUrls.length === 1 && trimmed === mediaUrls[0]

  // Mesaj yalnızca bilinen özel emojilerden oluşuyorsa büyük gösterilir.
  if (customEmojiByName && customEmojiByName.size > 0 && /^(:[a-z0-9_]{2,32}:)+$/.test(trimmed)) {
    const names = Array.from(trimmed.matchAll(/:([a-z0-9_]{2,32}):/g)).map((m) => m[1])
    if (names.every((name) => customEmojiByName.has(name))) {
      return (
        <div className="message-custom-only" aria-label={names.map((n) => `:${n}:`).join(' ')}>
          {names.map((name, idx) => (
            <CustomEmojiGlyph
              key={`${name}-${idx}`}
              emoji={customEmojiByName.get(name)!}
              size={44}
            />
          ))}
        </div>
      )
    }
  }

  return (
    <>
      {!isOnlySingleMedia && (
        <p className="message-text">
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
                {renderTextWithCustom(segment.value, String(index), customEmojiByName, onMentionClick)}
              </span>
            ),
          )}
        </p>
      )}

      {mediaUrls.map((url) => {
        const isGif = isGifMediaUrl(url)
        const starred = isGif && isFavorite(url)
        return (
          <div key={url} className="message-media-wrap">
            <button
              type="button"
              className="message-media-btn"
              title={t('messageContent.enlarge')}
              aria-label={t('messageContent.enlarge')}
              onClick={() => setLightboxSrc(url)}
            >
              <img className="message-media-img" src={url} alt={t('messageContent.chatImageAlt')} loading="lazy" />
            </button>
            {isGif && (
              <button
                type="button"
                className={`gif-star-btn message-media-star ${starred ? 'is-starred' : ''}`}
                title={starred ? t('messageContent.favRemove') : t('messageContent.favAdd')}
                aria-label={starred ? t('messageContent.favRemove') : t('messageContent.favAdd')}
                aria-pressed={starred}
                onClick={(event) => {
                  event.stopPropagation()
                  toggle({ url, previewUrl: url, title: t('common.chatGif') })
                }}
              >
                <i
                  className={starred ? 'fa-solid fa-star' : 'fa-regular fa-star'}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        )
      })}

      {linkPreviewUrls.map((url) => (
        <LinkPreviewCard key={url} url={url} />
      ))}

      {inviteCodes.map((code) => (
        <ServerInviteCard
          key={code}
          code={code}
          onJoined={onServerJoined}
          onGoToServer={onGoToServer}
        />
      ))}

      <ImageLightbox src={lightboxSrc} meta={mediaMeta} onClose={() => setLightboxSrc(null)} />
    </>
  )
}
