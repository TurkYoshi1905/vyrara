// Vyrara import-discord-template Edge Function
// Discord şablonunu sunucu tarafında çeker (CORS yok), normalize eder, önizleme döner.
// Kalıcı aktarım istemciden import_server_template RPC'si ile yapılır; bu fonksiyon
// yalnızca kullanıcı JWT'sini doğrular ve şablonu okur. service_role kullanılmaz.

import { createClient } from 'npm:@supabase/supabase-js@^2'

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  })
}

interface RawChannel {
  id?: string
  name?: string
  type?: number
  position?: number
  parent_id?: string | null
  topic?: string | null
}

function normalizeGuild(guild: Record<string, unknown>): Record<string, unknown> {
  const raw = Array.isArray(guild.channels) ? (guild.channels as RawChannel[]) : []
  const sorted = [...raw].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  const categories: Array<{ key: string; name: string; position: number }> = []
  const channels: Array<Record<string, unknown>> = []
  const skipped: Array<{ name: string; kind: number }> = []
  for (const ch of sorted) {
    const name = typeof ch.name === 'string' ? ch.name.trim() : ''
    if (!name) continue
    if (ch.type === 4) {
      categories.push({ key: ch.id ?? `cat-${categories.length}`, name: name.slice(0, 40), position: categories.length })
    } else if (ch.type === 0 || ch.type === 2) {
      channels.push({
        name,
        kind: ch.type === 0 ? 'text' : 'voice',
        topic: ch.type === 0 && typeof ch.topic === 'string' && ch.topic.trim() ? ch.topic.trim().slice(0, 120) : null,
        category_key: ch.parent_id ?? null,
        position: channels.length,
      })
    } else {
      skipped.push({ name, kind: ch.type ?? -1 })
    }
  }
  return {
    name: (typeof guild.name === 'string' && guild.name.trim() ? guild.name.trim() : 'Discord Sunucusu').slice(0, 80),
    description: typeof guild.description === 'string' && guild.description.trim() ? guild.description.trim().slice(0, 500) : null,
    categories,
    channels,
    skipped,
  }
}

Deno.serve(async (req: Request) => {
  // Tarayıcı supabase-js invoke öncesi CORS preflight gönderir; karşılanmazsa
  // gerçek POST hiç yapılamaz ve istemci genel hataya düşer.
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  // Yeni runtime'larda SUPABASE_ANON_KEY yerine publishable keys enjekte edilir.
  let anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  if (!anonKey) {
    try {
      const parsed = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}') as Record<string, string>
      anonKey = Object.values(parsed)[0] ?? ''
    } catch {
      anonKey = ''
    }
  }
  if (!supabaseUrl || !anonKey) return json({ error: 'env_not_configured' }, 500)

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) return json({ error: 'unauthorized' }, 401)
  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: userError } = await client.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401)

  let code = ''
  try {
    const body = (await req.json()) as { code?: unknown }
    code = typeof body.code === 'string' ? body.code.trim() : ''
  } catch {
    return json({ error: 'invalid_code' }, 400)
  }
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(code)) return json({ error: 'invalid_code' }, 400)

  let response: Response
  try {
    response = await fetch(`https://discord.com/api/v10/guilds/templates/${encodeURIComponent(code)}`, {
      headers: { 'User-Agent': 'VyraraTemplateImport/0.2.7' },
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return json({ error: 'fetch_failed' }, 502)
  }
  if (response.status === 404) return json({ error: 'not_found' })
  if (response.status === 429) return json({ error: 'rate_limited' })
  if (!response.ok) return json({ error: 'fetch_failed' }, 502)

  const text = (await response.text()).slice(0, 1_000_000)
  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(text) as Record<string, unknown>
  } catch {
    return json({ error: 'fetch_failed' }, 502)
  }
  const serialized = payload.serialized_template as Record<string, unknown> | undefined
  const guild = (serialized?.guild as Record<string, unknown> | undefined) ?? payload
  if (!guild || typeof guild !== 'object') return json({ error: 'not_found' })
  return json(normalizeGuild(guild))
})
