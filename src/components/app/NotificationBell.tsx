import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/context/auth-context'
import { formatMessageDateTime } from '@/lib/format'
import {
  getDesktopNotificationPermission,
  loadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  requestDesktopNotificationPermission,
  showDesktopNotification,
  subscribeToNotifications,
} from '@/lib/notifications'
import type { NotificationItem } from '@/lib/notifications'

interface NotificationBellProps {
  onNavigateServerChannel?: (serverId: string, channelId: string) => void
}

export function NotificationBell({ onNavigateServerChannel }: NotificationBellProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null)
  const [permission, setPermission] = useState(() => getDesktopNotificationPermission())

  const openNotificationTarget = useCallback(
    (item: NotificationItem) => {
      if (!item.read_at) {
        void markNotificationRead(item.id)
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id ? { ...entry, read_at: new Date().toISOString() } : entry,
          ),
        )
      }
      setOpen(false)
      setLiveToast(null)

      if (item.kind === 'dm_mention') {
        navigate(`/dm?user=${encodeURIComponent(item.actor_username)}`)
        return
      }
      if (item.server_id && item.channel_id) {
        if (onNavigateServerChannel) {
          onNavigateServerChannel(item.server_id, item.channel_id)
        } else {
          navigate(
            `/app?server=${encodeURIComponent(item.server_id)}&channel=${encodeURIComponent(item.channel_id)}`,
          )
        }
      }
    },
    [navigate, onNavigateServerChannel],
  )

  useEffect(() => {
    if (!user?.id) return
    let active = true

    void loadNotifications(user.id).then((rows) => {
      if (active) setItems(rows)
    })

    const unsubscribe = subscribeToNotifications(user.id, (incoming) => {
      if (!active) return
      setItems((current) =>
        current.some((item) => item.id === incoming.id) ? current : [incoming, ...current],
      )
      setLiveToast(incoming)

      const title =
        incoming.kind === 'dm_mention'
          ? `${incoming.actor_name} (DM)`
          : `${incoming.actor_name} · #${incoming.channel_name ?? 'kanal'}`
      showDesktopNotification(title, incoming.excerpt, () => openNotificationTarget(incoming))
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [user?.id, openNotificationTarget])

  useEffect(() => {
    if (!liveToast) return
    const timer = window.setTimeout(() => setLiveToast(null), 5500)
    return () => window.clearTimeout(timer)
  }, [liveToast])

  const unreadCount = items.filter((item) => !item.read_at).length

  async function handleEnableDesktop() {
    const result = await requestDesktopNotificationPermission()
    setPermission(result)
  }

  return (
    <div className="notif-wrap">
      <button
        type="button"
        className={`icon-button notif-bell ${open ? 'is-active' : ''}`}
        title="Bildirimler"
        aria-label="Bildirimler"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <i className="fa-solid fa-bell" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notif-bell__badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-popover" role="dialog" aria-label="Bildirimler">
          <header className="notif-popover__head">
            <strong>Bildirimler</strong>
            {unreadCount > 0 && user && (
              <button
                type="button"
                className="notif-popover__mark-all"
                onClick={() => {
                  void markAllNotificationsRead(user.id)
                  const now = new Date().toISOString()
                  setItems((current) =>
                    current.map((entry) => (entry.read_at ? entry : { ...entry, read_at: now })),
                  )
                }}
              >
                Tümünü okundu say
              </button>
            )}
          </header>

          {permission === 'default' && (
            <div className="notif-permission-bar">
              <span>Etiketlendiğinde masaüstü bildirimi al.</span>
              <button type="button" className="btn btn--primary" onClick={() => void handleEnableDesktop()}>
                İzin ver
              </button>
            </div>
          )}

          <div className="notif-popover__list">
            {items.length === 0 ? (
              <p className="notif-popover__empty">Henüz bildirimin yok.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notif-item ${!item.read_at ? 'is-unread' : ''}`}
                  onClick={() => openNotificationTarget(item)}
                >
                  <Avatar src={item.actor_avatar} name={item.actor_name} size={32} />
                  <div className="notif-item__body">
                    <div className="notif-item__title">
                      <strong>{item.actor_name}</strong>{' '}
                      <span>
                        {item.kind === 'dm_mention'
                          ? 'seni DM’de etiketledi'
                          : `#${item.channel_name ?? 'kanal'} kanalında etiketledi`}
                      </span>
                    </div>
                    <p className="notif-item__excerpt">{item.excerpt}</p>
                    <time>{formatMessageDateTime(item.created_at)}</time>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {liveToast && (
        <button
          type="button"
          className="notif-toast"
          onClick={() => openNotificationTarget(liveToast)}
        >
          <Avatar src={liveToast.actor_avatar} name={liveToast.actor_name} size={32} />
          <div className="notif-toast__body">
            <strong>
              {liveToast.actor_name}{' '}
              <small>
                {liveToast.kind === 'dm_mention'
                  ? '· DM'
                  : `· #${liveToast.channel_name ?? 'kanal'}`}
              </small>
            </strong>
            <span>{liveToast.excerpt}</span>
          </div>
        </button>
      )}
    </div>
  )
}
