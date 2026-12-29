import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { AttachButton } from '@/components/app/AttachButton'
import { EmojiPicker } from '@/components/app/EmojiPicker'
import { MessageContent } from '@/components/app/MessageContent'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import {
  FileTooLargeError,
  formatAttachmentMessage,
  uploadChatAttachment,
} from '@/lib/chat-upload'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import { ensureDmChannel, loadDmMessages, sendDmMessage, subscribeDmMessages } from '@/lib/social'
import type { DmMessage, FriendView } from '@/lib/social'

interface DmModalProps {
  open: boolean
  onClose: () => void
  friend: FriendView | null
  currentUserId: string | null
}

function formatTime(value: string, locale: string): string {
  return new Date(value).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

export function DmModal({ open, onClose, friend, currentUserId }: DmModalProps) {
  const [dmId, setDmId] = useState<string | null>(null)
  const [messages, setMessages] = useState<DmMessage[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { t, language } = useI18n()
  const endRef = useRef<HTMLDivElement>(null)
  const composerInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open || !friend || !currentUserId) return
    let active = true
    let unsubscribe: (() => void) | undefined
    setMessages([])
    setDmId(null)
    setNotice(null)

    void ensureDmChannel(currentUserId, friend.id)
      .then(async (id) => {
        if (!active) return
        setDmId(id)
        const rows = await loadDmMessages(id)
        if (!active) return
        setMessages(rows)
        unsubscribe = subscribeDmMessages(id, {
          onInsert: (message) => {
            if (!active) return
            setMessages((current) =>
              current.some((item) => item.id === message.id) ? current : [...current, message],
            )
          },
          onUpdate: (message) => {
            if (!active) return
            setMessages((current) =>
              current.map((item) => (item.id === message.id ? message : item)),
            )
          },
          onDelete: (messageId) => {
            if (!active) return
            setMessages((current) => current.filter((item) => item.id !== messageId))
          },
        })
      })
      .catch((cause) => {
        if (active) setNotice(errorMessage(cause, t('dm.errorOpen')))
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [open, friend, currentUserId, t])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function handleSend() {
    if (!dmId || !currentUserId || !draft.trim() || busy) return
    setBusy(true)
    setNotice(null)
    try {
      const message = await sendDmMessage(dmId, currentUserId, draft)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
      setDraft('')
      setPickerOpen(false)
    } catch (cause) {
      setNotice(errorMessage(cause, t('dm.errorSend')))
    } finally {
      setBusy(false)
    }
  }

  async function handleUploadFile(file: File | null | undefined) {
    if (!file || !dmId || !currentUserId || uploading) return
    setUploading(true)
    setNotice(null)
    try {
      const uploaded = await uploadChatAttachment(currentUserId, file)
      const message = await sendDmMessage(dmId, currentUserId, formatAttachmentMessage(uploaded))
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
    } catch (cause) {
      setNotice(
        cause instanceof FileTooLargeError
          ? cause.message
          : errorMessage(cause, t('common.uploadFailed')),
      )
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="dm-title"
      className="settings-modal dm-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// {t('dm.title').toUpperCase()}</span>
          {friend && (
            <Avatar
              className={`dm-modal__avatar status-${friend.status}`}
              src={friend.avatar_url}
              name={friend.display_name}
              status={friend.status}
              showStatus
              size={36}
            />
          )}
          <h2 id="dm-title">{friend ? `@${friend.username}` : t('dm.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      {notice && (
        <div className="settings-notice settings-notice--error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="dm-messages">
        {messages.length === 0 ? (
          <div className="dm-empty">
            <i className="fa-regular fa-comments" aria-hidden="true" />
            <span>{t('dm.empty')}</span>
          </div>
        ) : (
          messages.map((message) => {
            const own = message.author_id === currentUserId
            return (
              <article key={message.id} className={`dm-message ${own ? 'is-own' : ''}`}>
                <header className="dm-message__meta">
                  <strong>{own ? t('dm.you') : (friend?.display_name ?? t('common.member'))}</strong>
                  <time dateTime={message.created_at}>
                    {formatTime(message.created_at, localeForLanguage(language))}
                  </time>
                </header>
                {message.undecryptable ? (
                  <span className="decrypt-placeholder">
                    <i className="fa-solid fa-lock" aria-hidden="true" /> {t('dm.undecryptable')}
                  </span>
                ) : (
                  <MessageContent content={message.content} />
                )}
              </article>
            )
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="composer dm-composer">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            void handleUploadFile(file)
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="*/*"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            void handleUploadFile(file)
          }}
        />
        <AttachButton
          disabled={!dmId}
          uploading={uploading}
          onPickImage={() => imageInputRef.current?.click()}
          onPickFile={() => fileInputRef.current?.click()}
        />
        <button
          className={`composer__emoji ${pickerOpen ? 'is-active' : ''}`}
          type="button"
          data-picker-trigger="emoji"
          title={t('dm.emoji')}
          aria-label={t('dm.emoji')}
          aria-expanded={pickerOpen}
          onClick={() => {
            if (!pickerOpen) (document.activeElement as HTMLElement | null)?.blur()
            setPickerOpen(!pickerOpen)
          }}
        >
          <i className="fa-regular fa-face-smile" aria-hidden="true" />
        </button>
        <input
          ref={composerInputRef}
          className="composer__input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`${t('dm.placeholder')}...`}
          aria-label={t('dm.messageLabel')}
          maxLength={4000}
        />
        <button
          className="composer__send"
          type="button"
          title={t('chat.send')}
          aria-label={t('chat.send')}
          disabled={!dmId || !draft.trim() || busy}
          onClick={() => void handleSend()}
        >
          <i
            className={busy ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-paper-plane'}
            aria-hidden="true"
          />
        </button>
        {pickerOpen && (
          <EmojiPicker
            sticky
            onSelect={(emoji) => {
              setDraft((current) => current + emoji)
              setPickerOpen(false)
              composerInputRef.current?.focus({ preventScroll: true })
            }}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </div>
    </Overlay>
  )
}
