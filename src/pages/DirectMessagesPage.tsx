import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { EmojiPicker } from '@/components/app/EmojiPicker'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import {
  ensureDmChannel,
  loadDmMessages,
  loadFriends,
  loadRequests,
  removeFriend,
  respondFriendRequest,
  sendDmMessage,
  sendFriendRequest,
  subscribeDmMessages,
} from '@/lib/social'
import type { DmMessage, FriendView, RequestView } from '@/lib/social'
import '@/styles/workspace.css'

type Tab = 'friends' | 'requests' | 'add'

function formatTime(value: string, locale: string): string {
  return new Date(value).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

export function DirectMessagesPage() {
  const { user } = useAuth()
  const { t, language } = useI18n()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<Tab>('friends')
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const [friends, setFriends] = useState<FriendView[]>([])
  const [requests, setRequests] = useState<RequestView[]>([])
  const [query, setQuery] = useState('')
  const [username, setUsername] = useState('')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [active, setActive] = useState<FriendView | null>(null)
  const [dmId, setDmId] = useState<string | null>(null)
  const [messages, setMessages] = useState<DmMessage[]>([])
  const [draft, setDraft] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(async () => {
    if (!user) return
    const [nextFriends, nextRequests] = await Promise.all([
      loadFriends(user.id),
      loadRequests(user.id),
    ])
    setFriends(nextFriends)
    setRequests(nextRequests)

    const handle = searchParams.get('user')
    if (handle) {
      const found = nextFriends.find((friend) => friend.username === handle.toLowerCase())
      if (found) {
        setActive(found)
        setMobileView('chat')
      }
    }
  }, [user, searchParams])

  useEffect(() => {
    if (!user) return
    void refresh().catch((cause) =>
      setNotice({ kind: 'error', text: errorMessage(cause, 'Arkadaşlar yüklenemedi.') }),
    )
  }, [user, refresh])

  useEffect(() => {
    if (!active || !user) return
    let alive = true
    let unsubscribe: (() => void) | undefined
    setMessages([])
    void ensureDmChannel(user.id, active.id)
      .then(async (id) => {
        const rows = await loadDmMessages(id)
        if (!alive) return
        setDmId(id)
        setMessages(rows)
        unsubscribe = subscribeDmMessages(id, (message) => {
          if (!alive) return
          setMessages((current) =>
            current.some((item) => item.id === message.id) ? current : [...current, message],
          )
        })
        if (!alive) {
          unsubscribe()
          unsubscribe = undefined
        }
      })
      .catch((cause) => setNotice({ kind: 'error', text: errorMessage(cause, 'DM açılamadı.') }))
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [active, user])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function run(action: () => Promise<void>, success: string) {
    if (!user) return
    setBusy(true)
    setNotice(null)
    try {
      await action()
      await refresh()
      setNotice({ kind: 'ok', text: success })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'İşlem tamamlanamadı.') })
    } finally {
      setBusy(false)
    }
  }

  async function handleSend() {
    if (!dmId || !user || !draft.trim() || busy) return
    setBusy(true)
    try {
      const message = await sendDmMessage(dmId, user.id, draft)
      setMessages((current) =>
        current.some((item) => item.id === message.id) ? current : [...current, message],
      )
      setDraft('')
      setPickerOpen(false)
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Mesaj gönderilemedi.') })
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

  const filtered = friends.filter(
    (friend) =>
      friend.display_name.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')) ||
      friend.username.includes(query.toLowerCase()),
  )

  return (
    <div className="dm-page" data-view={mobileView}>
      <aside className="dm-page__sidebar">
        <header className="dm-page__head">
          <BrandMark size={26} />
          <strong>{t('dm.title')}</strong>
          <Link
            to="/app"
            className="icon-button"
            title="Sunuculara dön"
            aria-label="Sunuculara dön"
          >
            <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </Link>
        </header>

        <nav className="dm-tabs" aria-label="Direkt mesaj sekmeleri">
          <button
            className={tab === 'friends' ? 'is-active' : ''}
            type="button"
            onClick={() => setTab('friends')}
          >
            {t('friends.title')}
          </button>
          <button
            className={tab === 'requests' ? 'is-active' : ''}
            type="button"
            onClick={() => setTab('requests')}
          >
            {t('friends.requests')} {requests.length > 0 && <span>{requests.length}</span>}
          </button>
          <button
            className={tab === 'add' ? 'is-active' : ''}
            type="button"
            onClick={() => setTab('add')}
          >
            {t('friends.add')}
          </button>
        </nav>

        {notice && (
          <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
            <span>{notice.text}</span>
          </div>
        )}

        <div className="dm-page__list">
          {tab === 'friends' && (
            <>
              <label className="dm-search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`${t('shell.memberSearch')}...`}
                  aria-label={t('shell.memberSearch')}
                />
              </label>
              {filtered.map((friend) => (
                <button
                  key={friend.id}
                  className={`dm-list__item ${active?.id === friend.id ? 'is-active' : ''}`}
                  type="button"
                  onClick={() => {
                    setActive(friend)
                    setMobileView('chat')
                  }}
                >
                  <span className={`dm-list__avatar status-${friend.status}`}>
                    {friend.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="dm-list__names">
                    <strong>{friend.display_name}</strong>
                    <small>@{friend.username}</small>
                  </span>
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="settings-footnote">{t('friends.noFriends')}</p>
              )}
            </>
          )}

          {tab === 'requests' && (
            <>
              {requests.map((request) => (
                <div key={request.id} className="dm-list__item dm-list__item--static">
                  <span className="dm-list__avatar status-online">
                    {request.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="dm-list__names">
                    <strong>{request.display_name}</strong>
                    <small>@{request.username}</small>
                  </span>
                  <button
                    className="icon-button"
                    type="button"
                    title="Kabul et"
                    aria-label={`${request.display_name} isteğini kabul et`}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, true),
                        'İstek kabul edildi.',
                      )
                    }
                  >
                    <i className="fa-solid fa-check" aria-hidden="true" />
                  </button>
                  <button
                    className="icon-button icon-button--danger"
                    type="button"
                    title="Reddet"
                    aria-label={`${request.display_name} isteğini reddet`}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => respondFriendRequest(request.id, user!.id, request.user_id, false),
                        'İstek reddedildi.',
                      )
                    }
                  >
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {requests.length === 0 && (
                <p className="settings-footnote">{t('friends.noRequests')}</p>
              )}
            </>
          )}

          {tab === 'add' && (
            <form
              className="auth-form"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault()
                void run(async () => {
                  if (!user) return
                  await sendFriendRequest(user.id, username)
                  setUsername('')
                }, 'Arkadaş isteği gönderildi.')
              }}
            >
              <label className="field">
                <span className="field__label">Kullanıcı adı</span>
                <span className="field__control field__control--prefix">
                  <span className="field__prefix">@</span>
                  <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value.toLowerCase())}
                    placeholder="kullanici_adi"
                    maxLength={20}
                    required
                  />
                </span>
              </label>
              <button
                className="btn btn--primary"
                type="submit"
                disabled={busy || !username.trim()}
              >
                <i className="fa-solid fa-user-plus" aria-hidden="true" />{' '}
                {t('friends.sendRequest')}
              </button>
            </form>
          )}
        </div>
      </aside>

      <section className="dm-page__chat">
        <header className="chat-pane__head">
          <button
            className="icon-button chat-pane__mobile-trigger"
            type="button"
            aria-label="Arkadaş listesine dön"
            onClick={() => setMobileView('list')}
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </button>
          <i className="fa-regular fa-message" aria-hidden="true" />
          <strong>{active ? `@${active.username}` : 'Direkt mesaj'}</strong>
          {active && (
            <button
              className="icon-button icon-button--danger chat-pane__head-right"
              type="button"
              title={t('friends.remove')}
              aria-label={t('friends.remove')}
              disabled={busy}
              onClick={() =>
                void run(() => removeFriend(user!.id, active.id), 'Arkadaşlık kaldırıldı.').then(
                  () => setActive(null),
                )
              }
            >
              <i className="fa-solid fa-user-xmark" aria-hidden="true" />
            </button>
          )}
        </header>

        <div className="chat-pane__body dm-page__messages">
          {!active ? (
            <div className="dm-page__empty">
              <BrandMark size={56} />
              <h2>{t('dm.title')}</h2>
              <p>{t('dm.empty')}</p>
            </div>
          ) : (
            <>
              {messages.length === 0 && (
                <div className="dm-page__empty dm-page__empty--small">
                  <i className="fa-regular fa-comments" aria-hidden="true" />
                  <span>Henüz mesaj yok. İlk sen yaz.</span>
                </div>
              )}
              {messages.map((message) => {
                const own = message.author_id === user?.id
                return (
                  <article key={message.id} className={`message ${own ? 'is-own' : ''}`}>
                    <span className={`message__avatar status-${own ? 'online' : active.status}`}>
                      {(own
                        ? (user?.email?.slice(0, 1) ?? 'S')
                        : active.display_name
                      ).toUpperCase()}
                    </span>
                    <div className="message__content">
                      <header className="message__meta">
                        <strong>{own ? 'Sen' : active.display_name}</strong>
                        <time dateTime={message.created_at}>
                          {formatTime(message.created_at, language === 'en' ? 'en-GB' : 'tr-TR')}
                        </time>
                      </header>
                      <p>{message.content}</p>
                    </div>
                  </article>
                )
              })}
              <div ref={endRef} />
            </>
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
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={active ? `${t('dm.placeholder')}...` : t('dm.title')}
            aria-label="Mesaj"
            disabled={!active}
            maxLength={4000}
          />
          <button
            className="composer__send"
            type="button"
            title="Gönder"
            aria-label="Gönder"
            disabled={!active || !draft.trim() || busy}
            onClick={() => void handleSend()}
          >
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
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
      </section>
    </div>
  )
}
