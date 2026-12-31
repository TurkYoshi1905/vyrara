// Vyrara push-notifications Edge Function
// Supabase Database Webhook (INSERT on public.notifications) -> Web Push gönderir.
// Tetikleyici: notifications tablosuna INSERT. Header: x-vyrara-webhook-secret.

import { createClient } from 'npm:@supabase/supabase-js@^2'
import webPushImport from 'npm:web-push@^3.6.7'

interface VapidDetails {
  subject: string
  publicKey: string
  privateKey: string
}

interface PushSubscriptionPayload {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

interface WebPushModule {
  setVapidDetails: (details: VapidDetails) => void
  sendNotification: (subscription: PushSubscriptionPayload, payload: string) => Promise<unknown>
}

const webPush = webPushImport as unknown as WebPushModule

interface NotificationRecord {
  id: string
  user_id: string
  actor_id: string
  kind: 'mention' | 'dm_mention' | string
  server_id: string | null
  channel_id: string | null
  excerpt: string
}

interface PushSubscriptionRow {
  id: string
  endpoint: string
  p256dh: string
  auth_secret: string
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Sabit zamanlı karşılaştırma (manuel): uzunluk farkı da karışıma dahil edilir.
function secretEquals(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}

function errorStatusCode(error: unknown): number | undefined {
  if (error && typeof error === 'object') {
    const e = error as { statusCode?: unknown; status?: unknown }
    if (typeof e.statusCode === 'number') return e.statusCode
    if (typeof e.status === 'number') return e.status
  }
  return undefined
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const webhookSecret = Deno.env.get('PUSH_WEBHOOK_SECRET')
  if (!webhookSecret) return json({ error: 'webhook_secret_not_configured' }, 500)

  const provided = req.headers.get('x-vyrara-webhook-secret') ?? ''
  if (!secretEquals(provided, webhookSecret)) return json({ error: 'unauthorized' }, 401)

  let body: { type?: string; table?: string; record?: NotificationRecord }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }

  if (body.table !== 'notifications' || body.type !== 'INSERT' || !body.record) {
    return json({ ok: true, skipped: true })
  }
  const record = body.record

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'supabase_env_not_configured' }, 500)
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const { data: actor } = await supabase
    .from('profiles')
    .select('display_name, username')
    .eq('id', record.actor_id)
    .maybeSingle()
  const actorUsername: string = actor?.username ?? 'uye'
  const actorName: string = actor?.display_name ?? actor?.username ?? 'Bir üye'

  let channelName: string | null = null
  if (record.channel_id) {
    const { data: channel } = await supabase
      .from('channels')
      .select('name')
      .eq('id', record.channel_id)
      .maybeSingle()
    channelName = channel?.name ?? null
  }

  let serverName: string | null = null
  if (record.server_id) {
    const { data: server } = await supabase
      .from('servers')
      .select('name')
      .eq('id', record.server_id)
      .maybeSingle()
    serverName = server?.name ?? null
  }

  const title =
    actorName +
    (record.kind === 'dm_mention'
      ? ' (DM)'
      : channelName
        ? ` · #${channelName}`
        : serverName
          ? ` · ${serverName}`
          : '')

  const excerpt = record.excerpt ?? ''
  const textBody = excerpt.length > 180 ? `${excerpt.slice(0, 180)}…` : excerpt

  let url: string
  if (record.kind === 'dm_mention') {
    url = `/dm?user=${encodeURIComponent(actorUsername)}`
  } else {
    const params = new URLSearchParams()
    if (record.server_id) params.set('server', record.server_id)
    if (record.channel_id) params.set('channel', record.channel_id)
    const qs = params.toString()
    url = qs ? `/app?${qs}` : '/app'
  }

  const { data: subscriptions, error: subsError } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth_secret')
    .eq('user_id', record.user_id)
  if (subsError) {
    console.error('[push-notifications] subscriptions fetch failed:', subsError.message)
    return json({ error: 'subscriptions_fetch_failed' }, 500)
  }
  const rows = (subscriptions ?? []) as PushSubscriptionRow[]
  if (rows.length === 0) return json({ sent: 0, pruned: 0 })

  const vapidSubject = Deno.env.get('VAPID_SUBJECT')
  const vapidPublicKey =
    Deno.env.get('VITE_VAPID_PUBLIC_KEY') ?? Deno.env.get('VAPID_PUBLIC_KEY')
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')
  if (!vapidSubject || !vapidPublicKey || !vapidPrivateKey) {
    return json({ error: 'vapid_not_configured' }, 500)
  }
  webPush.setVapidDetails({
    subject: vapidSubject,
    publicKey: vapidPublicKey,
    privateKey: vapidPrivateKey,
  })

  const payload = JSON.stringify({
    title,
    body: textBody,
    icon: '/icon-192.png',
    tag: `vyrara-${record.id}`,
    url,
  })

  let sent = 0
  let pruned = 0
  for (const row of rows) {
    try {
      await webPush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth_secret } },
        payload,
      )
      sent += 1
    } catch (error) {
      const statusCode = errorStatusCode(error)
      if (statusCode === 404 || statusCode === 410) {
        const { error: deleteError } = await supabase
          .from('push_subscriptions')
          .delete()
          .eq('id', row.id)
        if (!deleteError) pruned += 1
        else console.error('[push-notifications] prune failed:', deleteError.message)
      } else {
        console.error(
          `[push-notifications] send failed (subscription ${row.id}):`,
          error instanceof Error ? error.message : String(error),
        )
      }
    }
  }

  return json({ sent, pruned })
})
