import { translateCurrent } from '@/lib/preferences'
import { isTauri } from '@/lib/platform'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export interface NotificationItem {
  id: string
  user_id: string
  actor_id: string
  kind: 'mention' | 'dm_mention'
  server_id: string | null
  channel_id: string | null
  dm_channel_id: string | null
  message_id: string | null
  excerpt: string
  read_at: string | null
  created_at: string
  actor_name: string
  actor_username: string
  actor_avatar: string | null
  channel_name: string | null
  server_name: string | null
}

const MENTION_REGEX = /(?:^|[\s(])@([a-z0-9_]{3,20})\b/gi

export function extractMentionUsernames(content: string): string[] {
  const found = new Set<string>()
  for (const match of content.matchAll(MENTION_REGEX)) {
    const handle = match[1]?.toLowerCase()
    if (handle) found.add(handle)
  }
  return Array.from(found)
}

export async function dispatchMentionNotifications(params: {
  actorId: string
  content: string
  kind: 'mention' | 'dm_mention'
  candidates: Array<{ id: string; username: string }>
  serverId?: string | null
  channelId?: string | null
  dmChannelId?: string | null
  messageId?: string | null
}): Promise<void> {
  if (!isSupabaseConfigured) return
  const handles = extractMentionUsernames(params.content)
  if (handles.length === 0) return

  const excerpt = params.content.trim().slice(0, 220)
  const targets = params.candidates.filter(
    (candidate) =>
      candidate.id !== params.actorId && handles.includes(candidate.username.toLowerCase()),
  )
  if (targets.length === 0) return

  const rows = targets.map((target) => ({
    user_id: target.id,
    actor_id: params.actorId,
    kind: params.kind,
    server_id: params.serverId ?? null,
    channel_id: params.channelId ?? null,
    dm_channel_id: params.dmChannelId ?? null,
    message_id: params.messageId ?? null,
    excerpt,
  }))

  const { error } = await supabase.from('notifications').insert(rows)
  if (error) {
    console.error('[Vyrara] Bildirim gönderilemedi:', error.message)
  }
}

interface RawNotificationRow {
  id: string
  user_id: string
  actor_id: string
  kind: 'mention' | 'dm_mention'
  server_id: string | null
  channel_id: string | null
  dm_channel_id: string | null
  message_id: string | null
  excerpt: string
  read_at: string | null
  created_at: string
  actor: { display_name: string; username: string; avatar_url: string | null } | null
  channel: { name: string } | null
  server: { name: string } | null
}

function mapNotification(row: RawNotificationRow): NotificationItem {
  return {
    id: row.id,
    user_id: row.user_id,
    actor_id: row.actor_id,
    kind: row.kind,
    server_id: row.server_id,
    channel_id: row.channel_id,
    dm_channel_id: row.dm_channel_id,
    message_id: row.message_id,
    excerpt: row.excerpt,
    read_at: row.read_at,
    created_at: row.created_at,
    actor_name: row.actor?.display_name ?? translateCurrent('common.member'),
    actor_username: row.actor?.username ?? 'uye',
    actor_avatar: row.actor?.avatar_url ?? null,
    channel_name: row.channel?.name ?? null,
    server_name: row.server?.name ?? null,
  }
}

export async function loadNotifications(userId: string): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, user_id, actor_id, kind, server_id, channel_id, dm_channel_id, message_id, excerpt, read_at, created_at, actor:profiles!notifications_actor_id_fkey(display_name, username, avatar_url), channel:channels(name), server:servers(name)',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(35)

  if (error) {
    console.error('[Vyrara] Bildirimler okunamadı:', error.message)
    return []
  }
  return ((data ?? []) as unknown as RawNotificationRow[]).map(mapNotification)
}

export async function loadNotificationById(id: string): Promise<NotificationItem | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, user_id, actor_id, kind, server_id, channel_id, dm_channel_id, message_id, excerpt, read_at, created_at, actor:profiles!notifications_actor_id_fkey(display_name, username, avatar_url), channel:channels(name), server:servers(name)',
    )
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null
  return mapNotification(data as unknown as RawNotificationRow)
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (!isSupabaseConfigured) return
  await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isSupabaseConfigured) return
  await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null)
}

export function subscribeToNotifications(
  userId: string,
  onInsert: (item: NotificationItem) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined

  const channel = supabase
    .channel(`vyrara-notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as { id?: string }
        if (!row?.id) return
        void loadNotificationById(row.id).then((full) => {
          if (full) onInsert(full)
        })
      },
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}

export function isDesktopNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getDesktopNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isDesktopNotificationSupported()) return 'unsupported'
  return window.Notification.permission
}

export async function requestDesktopNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isDesktopNotificationSupported()) return 'unsupported'
  return await window.Notification.requestPermission()
}

/** Tauri'de plugin durumunu, web'de Notification API'sini sorgular. */
export async function getNotificationPermissionAsync(): Promise<
  NotificationPermission | 'unsupported' | 'unknown'
> {
  if (isTauri()) {
    try {
      const plugin = await import('@tauri-apps/plugin-notification')
      const granted = await plugin.isPermissionGranted()
      return granted ? 'granted' : 'default'
    } catch {
      return 'unknown'
    }
  }
  const permission = getDesktopNotificationPermission()
  return permission === 'unsupported' ? 'unsupported' : permission
}

/** Bildirim iznini yalnızca kullanıcı tıklamasıyla ister (web + Tauri). */
export async function requestNotificationPermissionAsync(): Promise<
  NotificationPermission | 'unsupported' | 'unknown'
> {
  if (isTauri()) {
    try {
      const plugin = await import('@tauri-apps/plugin-notification')
      const perm = await plugin.requestPermission()
      return perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'default'
    } catch {
      return 'unknown'
    }
  }
  return requestDesktopNotificationPermission()
}

export function isTauriPlatform(): boolean {
  return isTauri()
}

export function showDesktopNotification(
  title: string,
  body: string,
  onClick?: () => void,
  tag?: string,
): void {
  // Tauri (Android/masaüstü): yerel bildirim plugin üzerinden.
  if (isTauri()) {
    if (document.visibilityState === 'visible' && document.hasFocus()) return
    void (async () => {
      try {
        const plugin = await import('@tauri-apps/plugin-notification')
        // İzin teslim anında istenmez; yalnızca daha önce verilmişse gönderilir.
        if (await plugin.isPermissionGranted()) {
          plugin.sendNotification({ title, body })
        }
      } catch {
        // Plugin yoksa uygulama içi toast yeter.
      }
    })()
    return
  }
  if (!isDesktopNotificationSupported()) return
  if (window.Notification.permission !== 'granted') return
  // Uygulama odaklıyken OS bildirimi basılmaz; uygulama içi toast/zil yeter (çift uyarı yok).
  if (document.visibilityState === 'visible' && document.hasFocus()) return
  try {
    const notification = new window.Notification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag,
    })
    if (onClick) {
      notification.onclick = () => {
        window.focus()
        onClick()
        notification.close()
      }
    }
  } catch {
    // Bazı tarayıcı ortamlarında Notification constructor kısıtlanabilir.
  }
}

/* ---------- Web Push (arka plan bildirimi) ---------- */

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(normalized)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

/**
 * Bildirim izni verilmişse push aboneliği oluşturur ve sunucuya kaydeder.
 * Yalnızca kullanıcı tıklamasıyla (gesture) çağrılmalı. Dönüş: abonelik kuruldu mu?
 */
export async function subscribeToPush(userId: string): Promise<boolean> {
  if (!isPushSupported() || !isSupabaseConfigured) return false
  // Public anahtar sır değildir; env yoksa üretim anahtarı varsayılanı kullanılır
  // (private anahtar yalnızca Edge secret'larında yaşar).
  const FALLBACK_VAPID_PUBLIC_KEY =
    'BNYhVj3UOyXFXnCDiU4MtJORClEA8DmnQp_-clpzMIf5xds5LxixFVjeUA5L3tPn9nKCpU5Yt7tgRM2Waby4yJM'
  const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || FALLBACK_VAPID_PUBLIC_KEY
  if (window.Notification.permission !== 'granted') return false
  try {
    const registration = await navigator.serviceWorker.ready
    const existing = await registration.pushManager.getSubscription()
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
      }))
    const json = subscription.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth_secret: json.keys.auth,
        user_agent: navigator.userAgent.slice(0, 300),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' },
    )
    if (error) {
      console.error('[Vyrara] Push aboneliği kaydedilemedi:', error.message)
      return false
    }
    return true
  } catch (cause) {
    console.warn('[Vyrara] Push aboneliği kurulamadı:', cause)
    return false
  }
}

export async function unsubscribeFromPush(userId: string): Promise<void> {
  if (!isPushSupported()) return
  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (subscription) {
      const endpoint = subscription.endpoint
      await subscription.unsubscribe()
      if (isSupabaseConfigured) {
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('endpoint', endpoint)
          .eq('user_id', userId)
      }
    }
  } catch {
    // Abonelik yoksa kapatma sessizce geçer.
  }
}
