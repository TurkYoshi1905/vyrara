import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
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

const EXPIRY_OPTIONS: Array<{ value: string; labelKey: TranslationKey }> = [
  { value: '43200', labelKey: 'invite.expiry30' },
  { value: '10080', labelKey: 'invite.expiry7' },
  { value: '1440', labelKey: 'invite.expiry1' },
  { value: '60', labelKey: 'invite.expiry1h' },
  { value: 'never', labelKey: 'invite.expiryNever' },
]

const MAX_USES_OPTIONS: Array<{ value: string; labelKey?: TranslationKey }> = [
  { value: 'unlimited', labelKey: 'invite.usesUnlimited' },
  { value: '1' },
  { value: '5' },
  { value: '10' },
  { value: '25' },
  { value: '50' },
  { value: '100' },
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
  const { t } = useI18n()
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
      setError(errorMessage(cause, t('invite.createFailed')))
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
            errorMessage(cause, t('invite.createFailedNoPerm')),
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
    setNotice(t('invite.createdNotice'))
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
    if (ok) setNotice(t('invite.channelUpdatedNotice'))
  }

  async function handleCopy() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError(t('invite.copyFailed'))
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
        t('invite.dmMessage').replace('{server}', server.name).replace('{link}', inviteUrl),
      )
      setSentIds((prev) => new Set(prev).add(friend.id))
    } catch (cause) {
      setError(errorMessage(cause, t('invite.sendFailed')))
    } finally {
      setSendingId(null)
    }
  }

  function expiryLabel(): string {
    if (!linkMeta) return ''
    if (!linkMeta.expiresAt) return t('invite.expiresNever')
    const remaining = new Date(linkMeta.expiresAt).getTime() - Date.now()
    if (remaining <= 0) return t('invite.expiresPassed')
    const hours = Math.round(remaining / 3600000)
    if (hours < 24) return t('invite.expiresInHours').replace('{n}', String(Math.max(hours, 1)))
    return t('invite.expiresInDays').replace('{n}', String(Math.round(hours / 24)))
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
              <span className="auth-eyebrow">{t('invite.settingsEyebrow')}</span>
              <h2 id="server-invite-title">{t('invite.settingsTitle')}</h2>
            </div>
            <button className="modal-close" type="button" onClick={onClose} aria-label={t('invite.close')}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </header>

          <div className="modal-body server-invite__settings">
            <div className="field">
              <span className="field__label">{t('invite.expiresAfter')}</span>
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
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field__label">{t('invite.maxUsesLabel')}</span>
              <select
                className="settings-select"
                value={maxUsesSel}
                onChange={(event) => setMaxUsesSel(event.target.value)}
              >
                {MAX_USES_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.labelKey
                      ? t(option.labelKey)
                      : t('invite.uses').replace('{n}', option.value)}
                  </option>
                ))}
              </select>
            </div>

            <div className="role-perm-switch">
              <div>
                <strong>{t('invite.temporary')}</strong>
                <small>{t('invite.temporaryDesc')}</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={temporary}
                aria-label={t('invite.temporary')}
                className={`settings-toggle ${temporary ? 'is-on' : ''}`}
                disabled={expirySel === 'never'}
                onClick={() => setTemporary((value) => !value)}
              >
                <span />
              </button>
            </div>

            <p className="server-invite__hint">{t('invite.newLinkHint')}</p>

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
                {t('invite.cancel')}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void handleCreateFromSettings()}
                disabled={creating}
              >
                {creating ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                    {t('invite.creating')}
                  </>
                ) : (
                  t('invite.createNew')
                )}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <header className="modal-head">
            <div>
              <span className="auth-eyebrow">{t('invite.eyebrow')}</span>
              <h2 id="server-invite-title">
                {t('invite.title').replace('{server}', server.name)}
              </h2>
            </div>
            <button className="modal-close" type="button" onClick={onClose} aria-label={t('invite.close')}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </header>

          <div className="modal-body server-invite">
            <p className="modal-lead">
              {targetChannel
                ? t('invite.leadWithChannel').replace('{channel}', targetChannel.name)
                : t('invite.leadToServer')}
            </p>

            <div className="server-invite__channel-row">
              <span className="field__label">{t('invite.targetChannel')}</span>
              <select
                className="settings-select settings-select--compact"
                value={targetChannelId ?? ''}
                disabled={!code || creating || textChannels.length === 0}
                onChange={(event) => void handleChannelChange(event.target.value)}
                aria-label={t('invite.targetChannel')}
              >
                {textChannels.length === 0 ? (
                  <option value="">{t('invite.noTextChannel')}</option>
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
                placeholder={t('invite.searchFriends')}
                aria-label={t('invite.searchFriends')}
              />
            </label>

            <div className="server-invite__list">
              {friendsLoading ? (
                <p className="server-invite__empty">{t('invite.friendsLoading')}</p>
              ) : friends.length === 0 ? (
                <p className="server-invite__empty">{t('invite.noFriends')}</p>
              ) : filteredFriends.length === 0 ? (
                <p className="server-invite__empty">{t('invite.noMatch')}</p>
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
                            <i className="fa-solid fa-check" aria-hidden="true" /> {t('invite.sent')}
                          </>
                        ) : sending ? (
                          <>
                            <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                            {t('invite.sending')}
                          </>
                        ) : (
                          t('invite.invite')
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
              <span className="field__label">{t('invite.linkLabel')}</span>
              <div className="server-invite__link-row">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  placeholder={t('invite.linkCreating')}
                  aria-label={t('invite.linkAria')}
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
                      <i className="fa-solid fa-check" aria-hidden="true" /> {t('invite.copied')}
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-link" aria-hidden="true" /> {t('invite.copy')}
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
                  <i className="fa-solid fa-gear" aria-hidden="true" /> {t('invite.linkSettings')}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Overlay>
  )
}
