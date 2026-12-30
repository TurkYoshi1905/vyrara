import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Session } from '@supabase/supabase-js'

const DEVICE_ID_KEY = 'vyrara.deviceId'

export interface UserDeviceRow {
  id: string
  user_id: string
  client_device_id: string
  auth_session_id: string | null
  browser: string | null
  os: string | null
  device_kind: string | null
  last_login_at: string
  last_seen_at: string
  revoked_at: string | null
  created_at: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Depolama yoksa (özel mod) aynı sayfa oturumu içinde kararlı kalmak için.
let cachedFallbackId: string | null = null

function fallbackUuidFromDateAndRandom(): string {
  const seed = `${Date.now().toString(16)}${Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0')}${Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0')}${Math.floor(
    Math.random() * 0xffffffff,
  )
    .toString(16)
    .padStart(8, '0')}`
  const hex = (seed + '0'.repeat(32)).slice(0, 32)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/** Her zaman UUID dönen üretici: randomUUID → getRandomValues → tarih+rastgele. */
export function generateDeviceUuid(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      crypto.getRandomValues(bytes)
      bytes[6] = (bytes[6]! & 0x0f) | 0x40
      bytes[8] = (bytes[8]! & 0x3f) | 0x80
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
    }
  } catch {
    // Son çareye düş.
  }
  return fallbackUuidFromDateAndRandom()
}

/** Bu tarayıcının kalıcı cihaz kimliği (localStorage). Her zaman UUID döner. */
export function getClientDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY)
    if (existing && UUID_RE.test(existing)) {
      cachedFallbackId = existing
      return existing
    }
  } catch {
    // Depolama yok/engelli: aşağıdaki önbellekli UUID'ye düş.
  }

  if (cachedFallbackId && UUID_RE.test(cachedFallbackId)) return cachedFallbackId

  const created = generateDeviceUuid()
  cachedFallbackId = created
  try {
    window.localStorage.setItem(DEVICE_ID_KEY, created)
  } catch {
    // Yazılamasa da önbellekteki UUID bu oturumda kararlı kalır.
  }
  return created
}

export function describeBrowserAndOs(): { browser: string; os: string; kind: string } {
  if (typeof navigator === 'undefined') return { browser: 'Bilinmeyen', os: 'Bilinmeyen', kind: 'desktop' }
  const ua = navigator.userAgent || ''
  let browser = 'Bilinmeyen tarayıcı'
  if (/Edg\//.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera'
  else if (/Firefox\//.test(ua)) browser = 'Firefox'
  else if (/Chrome\//.test(ua)) browser = 'Chrome'
  else if (/Safari\//.test(ua)) browser = 'Safari'

  let os = 'Bilinmeyen işletim sistemi'
  if (/Windows/.test(ua)) os = 'Windows'
  else if (/Android/.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS'
  else if (/Mac OS|Macintosh/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  const coarse =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  const isTablet = /iPad|Tablet/.test(ua) || (coarse && window.innerWidth > 768 && window.innerWidth <= 1180)
  const kind = isTablet ? 'tablet' : coarse && window.innerWidth <= 820 ? 'mobile' : 'desktop'
  return { browser, os, kind }
}

export function sessionIdFromJwt(accessToken: string | null | undefined): string | null {
  if (!accessToken) return null
  try {
    const payload = accessToken.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const parsed = JSON.parse(atob(padded)) as { session_id?: string }
    return typeof parsed.session_id === 'string' ? parsed.session_id : null
  } catch {
    return null
  }
}

/**
 * Giriş anında cihaz satırını kaydeder/günceller.
 * last_login_at yalnızca ilk kayıtta yazılır; güncellemede üzerine yazılmaz
 * (token yenileme / yeniden kayıt son girişi şişirmesin). revoked_at'e hiç
 * dokunulmaz: iptal edilmiş cihaz yeniden kayıtta canlanmaz; iptal ayrıca
 * revoked_sessions ile DB katmanında korunur.
 */
export async function registerCurrentDevice(session: Session | null): Promise<void> {
  if (!session?.user || !isSupabaseConfigured) return
  try {
    const { browser, os, kind } = describeBrowserAndOs()
    const now = new Date().toISOString()
    const clientDeviceId = getClientDeviceId()
    const authSessionId = sessionIdFromJwt(session.access_token)

    // Var olmayan cihaz eklenir, var olan atlanır (409 gürültüsü yok);
    // oturum/son görülme güncellemesi aşağıdaki update ile yapılır.
    const { error: insertError } = await supabase.from('user_devices').upsert(
      {
        user_id: session.user.id,
        client_device_id: clientDeviceId,
        auth_session_id: authSessionId,
        browser,
        os,
        device_kind: kind,
        last_login_at: now,
        last_seen_at: now,
      },
      { onConflict: 'user_id,client_device_id', ignoreDuplicates: true },
    )

    if (insertError) {
      console.warn('[Vyrara] Cihaz kaydı başarısız:', insertError.message)
      return
    }

    // Yeni satır ya da zaten var (23505): yalnızca oturum/son görülme tazelenir.
    const { error } = await supabase
      .from('user_devices')
      .update({
        auth_session_id: authSessionId,
        browser,
        os,
        device_kind: kind,
        last_seen_at: now,
      })
      .eq('user_id', session.user.id)
      .eq('client_device_id', clientDeviceId)
    if (error) console.warn('[Vyrara] Cihaz kaydı başarısız:', error.message)
  } catch (cause) {
    console.warn('[Vyrara] Cihaz kaydı başarısız:', cause)
  }
}

export async function touchCurrentDeviceSeen(): Promise<void> {
  if (!isSupabaseConfigured) return
  const { error } = await supabase
    .from('user_devices')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('client_device_id', getClientDeviceId())
  if (error) console.warn('[Vyrara] Cihaz son görülme güncellenemedi:', error.message)
}

export async function isCurrentDeviceRevoked(userId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  const { data, error } = await supabase
    .from('user_devices')
    .select('revoked_at')
    .eq('user_id', userId)
    .eq('client_device_id', getClientDeviceId())
    .maybeSingle()
  if (error) return false
  return Boolean(data?.revoked_at)
}

export async function loadMyDevices(): Promise<UserDeviceRow[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('user_devices')
    .select('*')
    .order('last_seen_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as UserDeviceRow[]
}

/** Tek cihazı çıkarır; RPC revoked_at + revoked_sessions kaydını DB'de yazar. */
export async function revokeDevice(deviceRowId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_my_device', { p_device_row_id: deviceRowId })
  if (error) throw error
}

/** Bu cihaz dışındaki tüm oturumları çıkarır. */
export async function revokeOtherDevices(): Promise<void> {
  const { error } = await supabase.rpc('revoke_my_other_devices')
  if (error) throw error
}
