import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { errorMessage } from '@/lib/error-message'
import {
  createInvite,
  deleteMyInvites,
  ensureDmChannel,
  loadFriends,
  loadMyLatestInvite,
  sendDmMessage,
} from '@/lib/social'
import type { FriendView, InviteOptions } from '@/lib/social'
import type { Channel, Server } from '@/types/workspace'

interface ServerInviteModalProps {
  open: boolean
  onClose: () => void
  server: Server | null
  channels: Channel[]
  currentUserId: string | null
}

interface LinkMeta {
  expiresAt: string | null
  maxUses: number | null
  isTemporary: boolean
  channelId: string | null
}

const EXPIRY_OPTIONS = [
  { value: '43200', label: '30 gün' },
  { value: '10080', label: '7 gün' },
  { value: '1440', label: '1 gün' },
  { value: '60', label: '1 saat' },
  { value: 'never', label: 'Hiç sona ermez' },
]

const MAX_USES_OPTIONS = [
  { value: 'unlimited', label: 'Limit yok' },
  { value: '1', label: '1 kullanım' },
  { value: '5', label: '5 kullanım' },
  { value: '10', label: '10 kullanım' },
  { value: '25', label: '25 kullanım' },
  { value: '50', label: '50 kullanım' },
  { value: '100', label: '100 kullanım' },
]

function deriveExpirySel(expiresAt: string | null): string {
  if (!expiresAt) return 'never'
  const minutes = Math.round((new Date(expiresAt).getTime() - Date.now()) / 60000)
  if (minutes <= 120) return '60'
  if (minutes <= 2160) return '1440'
  if (minutes <= 20160) return '10080'
  return '43200'
}

export function ServerInviteModal({
  open,
  onClose,
  server,
  channels,
  currentUserId,
}: ServerInviteModalProps) {
  const [view, setView] = useState<'main' | 'settings'>('main')
  const [friends, setFriends] = useState<FriendView[]>([])
  const [friendsLoading, setFriendsLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [linkMeta, setLinkMeta] = useState<LinkMeta | null>(null)
  const [targetChannelId, setTargetChannelId] = useState<string | null>(null)
  const [expirySel, setExpirySel] = useState('43200')
  const [maxUsesSel, setMaxUsesSel] = useState('unlimited')
  const [temporary, setTemporary] = useState(false)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [sentIds, setSentIds] = useState<ReadonlySet<string>>(new Set())
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const channelsRef = useRef(channels)
  useEffect(() => {
    channelsRef.current = channels
  }, [channels])

  const textChannels = useMemo(
    () => channels.filter((channel) => channel.kind === 'text'),
    [channels],
  )
  const targetChannel = textChannels.find((channel) => channel.id === targetChannelId) ?? null
  const inviteUrl = code ? `${window.location.origin}/invite/${code}` : ''

  const filteredFriends = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('tr')
    if (!needle) return friends
    return friends.filter(
      (friend) =>
        friend.display_name.toLocaleLowerCase('tr').includes(needle) ||
        friend.username.toLocaleLowerCase('tr').includes(needle),
    )
  }, [friends, query])

  function optionsFromSelects(channelId: string | null): InviteOptions {
    return {
      channelId: channelId ?? undefined,
      expiresAt:
        expirySel === 'never'
          ? null
          : new Date(Date.now() + Number(expirySel) * 60000).toISOString(),
      maxUses: maxUsesSel === 'unlimited' ? null : Number(maxUsesSel),
      isTemporary: expirySel !== 'never' && temporary,
    }
  }

  async function createFreshLink(channelId: string | null, options?: InviteOptions): Promise<boolean> {
    if (!server || !currentUserId) return false
    setCreating(true)
    setError(null)
    try {
      await deleteMyInvites(server.id, currentUserId)
      const opts = options ?? optionsFromSelects(channelId)
      const newCode = await createInvite(server.id, currentUserId, opts)
      setCode(newCode)
      setCopied(false)
      setSentIds(new Set())
      setLinkMeta({
        expiresAt: opts.expiresAt ?? null,
        maxUses: opts.maxUses ?? null,
        isTemporary: Boolean(opts.isTemporary),
        channelId,
      })
      return true
    } catch (cause) {
      setError(errorMessage(cause, 'Davet bağlantısı oluşturulamadı.'))
      return false
    } finally {
      setCreating(false)
    }
  }

  useEffect(() => {
    if (!open || !server || !currentUserId) return
    let active = true
    setView('main')
    setQuery('')
    setCopied(false)
    setSentIds(new Set())
    setError(null)
    setNotice(null)
    setCode(null)
    setLinkMeta(null)
    setExpirySel('43200')
    setMaxUsesSel('unlimited')
    setTemporary(false)

    const fallbackChannelId =
      channelsRef.current.find((channel) => channel.kind === 'text')?.id ?? null
    setTargetChannelId(fallbackChannelId)

    void (async () => {
      setFriendsLoading(true)
      const [friendsResult, latestResult] = await Promise.allSettled([
        loadFriends(currentUserId),
        loadMyLatestInvite(server.id),
      ])
      if (!active) return
      if (friendsResult.status === 'fulfilled') setFriends(friendsResult.value)
      setFriendsLoading(false)

      const latest = latestResult.status === 'fulfilled' ? latestResult.value : null
      if (latest) {
        setCode(latest.code)
        setLinkMeta({
          expiresAt: latest.expires_at,
          maxUses: latest.max_uses,
          isTemporary: latest.is_temporary,
          channelId: latest.channel_id,
        })
        if (
          latest.channel_id &&
          channelsRef.current.some((channel) => channel.id === latest.channel_id)
        ) {
          setTargetChannelId(latest.channel_id)
        }
        return
      }

      try {
        const opts: InviteOptions = {
          channelId: fallbackChannelId ?? undefined,
          expiresAt: new Date(Date.now() + 43200 * 60000).toISOString(),
          maxUses: null,
          isTemporary: false,
        }
        const newCode = await createInvite(server.id, currentUserId, opts)
        if (!active) return
        setCode(newCode)
        setLinkMeta({
          expiresAt: opts.expiresAt ?? null,
          maxUses: null,
          isTemporary: false,
          channelId: fallbackChannelId,
        })
      } catch (cause) {
        if (active) {
          setError(
            errorMessage(
              cause,
              'Davet bağlantısı oluşturulamadı. Davet oluşturma yetkin olmayabilir.',
            ),
          )
        }
      }
    })()

    return () => {
      active = false
    }
    // channels ilk açılışta ref üzerinden okunur; her workspace yenilemesinde sıfırdan yükleme yapılmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, server?.id, currentUserId])

  function openSettings() {
    if (linkMeta) {
      setExpirySel(deriveExpirySel(linkMeta.expiresAt))
      setMaxUsesSel(linkMeta.maxUses ? String(linkMeta.maxUses) : 'unlimited')
      setTemporary(linkMeta.isTemporary)
    }
    setError(null)
    setView('settings')
  }

  async function handleCreateFromSettings() {
    const ok = await createFreshLink(targetChannelId)
    if (!ok) return
    setView('main')
    setNotice('Yeni davet bağlantısı oluşturuldu.')
  }

  async function handleChannelChange(channelId: string) {
    setTargetChannelId(channelId)
    if (!code || !linkMeta) return
    const ok = await createFreshLink(channelId, {
      channelId: channelId || undefined,
      expiresAt: linkMeta.expiresAt,
      maxUses: linkMeta.maxUses,
      isTemporary: linkMeta.isTemporary,
    })
    if (ok) setNotice('Bağlantı yeni varış kanalıyla güncellendi.')
  }

  async function handleCopy() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Bağlantı kopyalanamadı; bağlantıyı elle kopyalayabilirsin.')
    }
  }

  async function handleInviteFriend(friend: FriendView) {
    if (!server || !currentUserId || !code || sendingId || sentIds.has(friend.id)) return
    setSendingId(friend.id)
    setError(null)
    try {
      const dmId = await ensureDmChannel(currentUserId, friend.id)
      await sendDmMessage(
        dmId,
        currentUserId,
        `${server.name} sunucusuna davetlisiniz: ${inviteUrl}`,
      )
      setSentIds((prev) => new Set(prev).add(friend.id))
    } catch (cause) {
      setError(errorMessage(cause, 'Davet gönderilemedi.'))
    } finally {
      setSendingId(null)
    }
  }

  function expiryLabel(): string {
    if (!linkMeta) return ''
    if (!linkMeta.expiresAt) return 'Bu bağlantının süresi dolmaz.'
    const remaining = new Date(linkMeta.expiresAt).getTime() - Date.now()
    if (remaining <= 0) return 'Bu bağlantının süresi doldu.'
    const hours = Math.round(remaining / 3600000)
    if (hours < 24) return `Bu bağlantı ${Math.max(hours, 1)} saat içinde dolacak.`
    return `Bu bağlantı ${Math.round(hours / 24)} gün içinde dolacak.`
  }

  if (!server) return null

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="server-invite-title"
      className="small-modal server-invite-modal"
    >
      {view === 'settings' ? (
        <>
          <header className="modal-head">
            <div>
              <span className="auth-eyebrow">// DAVET BAĞLANTISI</span>
              <h2 id="server-invite-title">Davet bağlantısı ayarları</h2>
            </div>
            <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </header>

          <div className="modal-body server-invite__settings">
            <div className="field">
              <span className="field__label">Daha sonra sona erer</span>
              <select
                className="settings-select"
                value={expirySel}
                onChange={(event) => {
                  setExpirySel(event.target.value)
                  if (event.target.value === 'never') setTemporary(false)
                }}
              >
                {EXPIRY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field__label">Maksimum kullanım sayısı</span>
              <select
                className="settings-select"
                value={maxUsesSel}
                onChange={(event) => setMaxUsesSel(event.target.value)}
              >
                {MAX_USES_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="role-perm-switch">
              <div>
                <strong>Geçici üyelik ver</strong>
                <small>
                  Geçici üyelere bir rol atanmadığı takdirde, bağlantı sona erdiğinde
                  sunucudan otomatik çıkarılırlar.
                </small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={temporary}
                aria-label="Geçici üyelik ver"
                className={`settings-toggle ${temporary ? 'is-on' : ''}`}
                disabled={expirySel === 'never'}
                onClick={() => setTemporary((value) => !value)}
              >
                <span />
              </button>
            </div>

            <p className="server-invite__hint">
              Yeni bağlantı oluşturduğunda bu sunucudaki eski davet bağlantıların geçersiz olur.
            </p>

            {error && (
              <div className="settings-notice settings-notice--error" role="alert">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="server-invite__actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setView('main')}
                disabled={creating}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void handleCreateFromSettings()}
                disabled={creating}
              >
                {creating ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Oluşturuluyor
                  </>
                ) : (
                  'Yeni Bağlantı Oluştur'
                )}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <header className="modal-head">
            <div>
              <span className="auth-eyebrow">// SUNUCUYA DAVET</span>
              <h2 id="server-invite-title">
                Arkadaşlarını {server.name} sunucusuna davet et
              </h2>
            </div>
            <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </header>

          <div className="modal-body server-invite">
            <p className="modal-lead">
              Davet edilenler{' '}
              {targetChannel ? (
                <>
                  <i className="fa-solid fa-hashtag" aria-hidden="true" /> {targetChannel.name}{' '}
                  kanalına
                </>
              ) : (
                'sunucuya'
              )}{' '}
              yönlendirilir.
            </p>

            <div className="server-invite__channel-row">
              <span className="field__label">Varış kanalı</span>
              <select
                className="settings-select settings-select--compact"
                value={targetChannelId ?? ''}
                disabled={!code || creating || textChannels.length === 0}
                onChange={(event) => void handleChannelChange(event.target.value)}
                aria-label="Varış kanalı"
              >
                {textChannels.length === 0 ? (
                  <option value="">Metin kanalı yok</option>
                ) : (
                  textChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      #{channel.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <label className="server-invite__search">
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Arkadaşlarını ara"
                aria-label="Arkadaşlarını ara"
              />
            </label>

            <div className="server-invite__list">
              {friendsLoading ? (
                <p className="server-invite__empty">Arkadaşlar yükleniyor…</p>
              ) : friends.length === 0 ? (
                <p className="server-invite__empty">
                  Henüz arkadaşın yok. Bağlantıyı kopyalayıp paylaşabilirsin.
                </p>
              ) : filteredFriends.length === 0 ? (
                <p className="server-invite__empty">Aramanla eşleşen arkadaş yok.</p>
              ) : (
                filteredFriends.map((friend) => {
                  const sent = sentIds.has(friend.id)
                  const sending = sendingId === friend.id
                  return (
                    <div key={friend.id} className="server-invite__friend">
                      <Avatar
                        src={friend.avatar_url}
                        name={friend.display_name}
                        status={friend.status}
                        device={friend.last_device ?? null}
                        showMobileIndicator
                        showStatus
                        size={36}
                      />
                      <span className="server-invite__friend-names">
                        <strong>{friend.display_name}</strong>
                        <small>@{friend.username}</small>
                      </span>
                      <button
                        type="button"
                        className={`btn ${sent ? 'btn--ghost' : 'btn--primary'} server-invite__send`}
                        disabled={!code || sent || sending}
                        onClick={() => void handleInviteFriend(friend)}
                      >
                        {sent ? (
                          <>
                            <i className="fa-solid fa-check" aria-hidden="true" /> Gönderildi
                          </>
                        ) : sending ? (
                          <>
                            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                            Gönderiliyor
                          </>
                        ) : (
                          'Davet et'
                        )}
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {error && (
              <div className="settings-notice settings-notice--error" role="alert">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="settings-notice settings-notice--ok" role="status">
                <i className="fa-solid fa-circle-check" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <div className="server-invite__link-block">
              <span className="field__label">Sunucu davet bağlantısı</span>
              <div className="server-invite__link-row">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  placeholder="Bağlantı oluşturuluyor…"
                  aria-label="Davet bağlantısı"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button
                  type="button"
                  className="btn btn--primary server-invite__copy"
                  disabled={!code}
                  onClick={() => void handleCopy()}
                >
                  {copied ? (
                    <>
                      <i className="fa-solid fa-check" aria-hidden="true" /> Kopyalandı
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-link" aria-hidden="true" /> Kopyala
                    </>
                  )}
                </button>
              </div>
              <div className="server-invite__meta-row">
                <span>{expiryLabel()}</span>
                <button
                  type="button"
                  className="server-invite__settings-link"
                  onClick={openSettings}
                >
                  <i className="fa-solid fa-gear" aria-hidden="true" /> Bağlantı ayarları
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Overlay>
  )
}
