import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Avatar } from '@/components/ui/Avatar'
import { EmojiPicker } from '@/components/app/EmojiPicker'
import { MessageContent } from '@/components/app/MessageContent'
import { errorMessage } from '@/lib/error-message'
import { formatMessageClock, formatMessageDateTime } from '@/lib/format'
import { useI18n } from '@/hooks/useI18n'
import { loadMessages, sendMessage, subscribeToMessages } from '@/lib/messages'
import { VERSION_LABEL } from '@/version'
import type { ChatMessage } from '@/types/message'
import type { Channel, WorkspaceMember } from '@/types/workspace'

interface ChatPanelProps {
  channel: Channel | null
  memberCount: number
  membersOpen: boolean
  onToggleMembers: () => void
  onOpenChannels: () => void
  members: WorkspaceMember[]
  currentUserId: string | null
  configured: boolean
}

export function ChatPanel({
  channel,
  memberCount,
  membersOpen,
  onToggleMembers,
  onOpenChannels,
  members,
  currentUserId,
  configured,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [live, setLive] = useState(false)
  const { t } = useI18n()
  const endRef = useRef<HTMLDivElement>(null)

  const authors = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const isVoice = channel?.kind === 'voice'
  const channelId = channel?.id ?? null

  useEffect(() => {
    setMessages([])
    setError(null)
    setPickerOpen(false)
    if (!channelId) return

    let active = true
    void loadMessages(channelId).then((rows) => {
      if (active) setMessages(rows)
    })

    const unsubscribe = subscribeToMessages(channelId, (message) => {
      if (!active) return
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
    })
    setLive(configured)

    return () => {
      active = false
      unsubscribe()
      setLive(false)
    }
  }, [channelId, configured])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function handleSend() {
    if (!channel || !currentUserId || !draft.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const message = await sendMessage(channel.id, currentUserId, draft)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
      setDraft('')
      setPickerOpen(false)
    } catch (cause) {
      setError(errorMessage(cause, 'Mesaj gönderilemedi.'))
    } finally {
      setBusy(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  return (
    <section className="chat-pane" aria-label="Sohbet">
      <header className="chat-pane__head">
        <button
          className="icon-button chat-pane__mobile-trigger"
          type="button"
          title="Kanallar"
          aria-label="Kanalları aç"
          onClick={onOpenChannels}
        >
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>
        <i className={`fa-solid ${isVoice ? 'fa-volume-high' : 'fa-hashtag'}`} aria-hidden="true" />
        <strong>{channel?.name ?? 'kanal-yok'}</strong>
        {channel?.topic && (
          <>
            <span className="chat-pane__divider" aria-hidden="true" />
            <span className="chat-pane__topic">{channel.topic}</span>
          </>
        )}
        <span className="chat-pane__head-right">
          {configured && live && <span className="chat-pane__live">{t('chat.live')}</span>}
          <button
            className={`icon-button ${membersOpen ? 'is-active' : ''}`}
            type="button"
            title="Üyeleri göster"
            aria-label="Üyeleri göster"
            aria-pressed={membersOpen}
            onClick={onToggleMembers}
          >
            <i className="fa-solid fa-users" aria-hidden="true" />
          </button>
          <span className="chat-pane__beta">{VERSION_LABEL.toUpperCase()}</span>
        </span>
      </header>

      <div className="chat-pane__body">
        {channel ? (
          <div className="channel-intro">
            <div className={`channel-intro__mark ${isVoice ? 'is-voice' : ''}`}>
              <i
                className={`fa-solid ${isVoice ? 'fa-volume-high' : 'fa-hashtag'}`}
                aria-hidden="true"
              />
            </div>
            <h2>{isVoice ? 'Ses kanalı' : `#${channel.name}`}</h2>
            <p>{channel.topic ?? 'Bu kanalın bir konusu yok.'}</p>
            <span className="channel-intro__meta">{memberCount} üye bağlı</span>
          </div>
        ) : (
          <div className="channel-intro">
            <div className="channel-intro__mark">
              <i className="fa-solid fa-hashtag" aria-hidden="true" />
            </div>
            <h2>Kanal seçilmedi.</h2>
            <p>
              {configured
                ? 'Soldan bir kanal seç, sohbet burada başlayacak.'
                : 'Supabase bağlantısı kurulduğunda kanallar burada listelenecek.'}
            </p>
          </div>
        )}

        {channel && (
          <div className="message-list" aria-live="polite">
            {messages.length === 0 ? (
              <div className="message-empty">
                <BrandMark size={42} />
                <span>
                  {configured
                    ? 'Bu kanal henüz sessiz. İlk mesajı sen at.'
                    : 'Mesajlar için Supabase bağlantısı gerekli.'}
                </span>
              </div>
            ) : (
              messages.map((message, index) => {
                const author = authors.get(message.author_id)
                const previous = messages[index - 1]
                const grouped = previous?.author_id === message.author_id
                const own = message.author_id === currentUserId
                return (
                  <article
                    key={message.id}
                    className={`message ${grouped ? 'is-grouped' : ''} ${own ? 'is-own' : ''}`}
                  >
                    <Avatar
                      className={`message__avatar status-${author?.status ?? 'online'}`}
                      src={author?.avatar_url}
                      name={author?.display_name ?? '?'}
                      status={author?.status ?? 'online'}
                      showStatus
                      size={40}
                    />
                    {grouped && (
                      <time
                        className="message__hover-time"
                        dateTime={message.created_at}
                        title={formatMessageDateTime(message.created_at)}
                        aria-hidden="true"
                      >
                        {formatMessageClock(message.created_at)}
                      </time>
                    )}
                    <div className="message__content">
                      {!grouped && (
                        <header className="message__meta">
                          <strong>{author?.display_name ?? 'Üye'}</strong>
                          <time dateTime={message.created_at}>
                            {formatMessageDateTime(message.created_at)}
                          </time>
                        </header>
                      )}
                      <MessageContent content={message.content} />
                    </div>
                  </article>
                )
              })
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <div className="composer">
        <button
          className={`composer__emoji ${pickerOpen ? 'is-active' : ''}`}
          type="button"
          title="Emoji seç"
          aria-label="Emoji seç"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((open) => !open)}
        >
          <i className="fa-regular fa-face-smile" aria-hidden="true" />
        </button>
        <input
          className="composer__input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={configured && channel ? `${t('chat.placeholder')}...` : t('chat.connecting')}
          aria-label="Mesaj"
          disabled={!configured || !channel || isVoice}
          maxLength={4000}
        />
        <button
          className="composer__send"
          type="button"
          title="Gönder"
          aria-label="Gönder"
          disabled={!configured || !channel || !draft.trim() || busy || isVoice}
          onClick={() => void handleSend()}
        >
          {busy ? (
            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
          ) : (
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
          )}
        </button>

        {pickerOpen && (
          <EmojiPicker
            onSelect={(emoji) => {
              setDraft((current) => current + emoji)
              setPickerOpen(false)
            }}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </div>

      {error && (
        <div className="composer-error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
        </div>
      )}
    </section>
  )
}
