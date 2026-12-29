import { getClientDeviceId } from '@/lib/devices'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

/**
 * DM uçtan uca şifreleme: mesaj başına taze AES-GCM-256 anahtarı, her üye
 * cihazı için mesajlık ephemeral ECDH (P-256) anahtarıyla türetilen AES-KW
 * sarmalayıcısıyla sarılır. Private anahtar IndexedDB'de saklanır ve dışarı
 * çıkarılamaz; yalnızca public JWK dm_device_keys'e yazılır.
 */
const DB_NAME = 'vyrara-e2ee'
const DB_VERSION = 1
const STORE = 'deviceKeys'

interface StoredKey {
  deviceId: string
  userId: string
  privateKey: CryptoKey
  publicJwk: JsonWebKey
}

interface WrappedKeyEntry {
  u: string
  d: string
  k: string
}

/** `ep`: mesajlık ephemeral ECDH public anahtarı (alıcı ECDH için gerekli). */
interface Envelope {
  v: 1
  ep: JsonWebKey
  iv: string
  ct: string
  w: WrappedKeyEntry[]
}

interface DeviceKeyRow {
  user_id: string
  device_id: string
  public_key: string
}

export interface SealedText {
  content: string | null
  enc_envelope: string | null
}

function hasSubtle(): boolean {
  return typeof crypto !== 'undefined' && Boolean(crypto.subtle)
}

// --- base64url ---------------------------------------------------------------

function b64urlEncode(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

// --- IndexedDB (küçük wrapper; IDB yoksa bellek içi yedeğe düşülür) -----------

let memoryKey: StoredKey | null = null

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'deviceId' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function idbGet(deviceId: string): Promise<StoredKey | null> {
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openDb()
      try {
        const tx = db.transaction(STORE, 'readonly')
        const found = await requestToPromise(tx.objectStore(STORE).get(deviceId) as IDBRequest<StoredKey | undefined>)
        if (found) {
          memoryKey = found
          return found
        }
      } finally {
        db.close()
      }
    } catch {
      // IDB kullanılamıyorsa bellek yedeğine düşülür.
    }
  }
  return memoryKey?.deviceId === deviceId ? memoryKey : null
}

async function idbPut(record: StoredKey): Promise<void> {
  memoryKey = record
  if (typeof indexedDB === 'undefined') return
  try {
    const db = await openDb()
    try {
      const tx = db.transaction(STORE, 'readwrite')
      await requestToPromise(tx.objectStore(STORE).put(record) as IDBRequest<IDBValidKey>)
    } finally {
      db.close()
    }
  } catch {
    // Bellek yedeği bu oturum için yeterli.
  }
}

// --- Cihaz anahtarı ----------------------------------------------------------

/** generateKey public'i çıkarabilmek için extractable üretir; private saklanmadan önce çıkarılamaz kopyaya çevrilir. */
async function nonExtractableCopy(key: CryptoKey): Promise<CryptoKey> {
  try {
    const jwk = await crypto.subtle.exportKey('jwk', key)
    return await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      ['deriveKey'],
    )
  } catch {
    return key
  }
}

let ensureCache: { userId: string; promise: Promise<void> } | null = null

/**
 * Bu cihazın ECDH anahtar çiftini garanti eder ve public anahtarı
 * dm_device_keys'e yazar. Idempotent ve cache'lidir; hata uygulamayı
 * bozmadan yutulur (şifreleme tarafı legacy düz metne düşer).
 */
export function ensureMyDeviceKey(userId: string): Promise<void> {
  if (!userId || !hasSubtle() || !isSupabaseConfigured) return Promise.resolve()
  if (ensureCache?.userId === userId) return ensureCache.promise
  const promise = (async () => {
    try {
      const deviceId = getClientDeviceId()
      const stored = await idbGet(deviceId)
      let publicJwk = stored?.userId === userId ? stored.publicJwk : null
      if (!publicJwk) {
        const pair = await crypto.subtle.generateKey(
          { name: 'ECDH', namedCurve: 'P-256' },
          true,
          ['deriveKey'],
        )
        publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey)
        await idbPut({
          deviceId,
          userId,
          privateKey: await nonExtractableCopy(pair.privateKey),
          publicJwk,
        })
      }
      await supabase.from('dm_device_keys').upsert(
        { user_id: userId, device_id: deviceId, public_key: JSON.stringify(publicJwk) },
        { onConflict: 'user_id,device_id' },
      )
    } catch (cause) {
      if (ensureCache?.userId === userId) ensureCache = null
      console.warn('[Vyrara] DM cihaz anahtarı hazırlanmadı:', cause)
    }
  })()
  ensureCache = { userId, promise }
  return promise
}

// --- Şifreleme / çözme -------------------------------------------------------

function legacySeal(plaintext: string): SealedText {
  return { content: plaintext, enc_envelope: null }
}

function parsePublicJwk(text: string): JsonWebKey {
  const parsed: unknown = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object') throw new Error('Geçersiz cihaz public anahtarı.')
  return parsed as JsonWebKey
}

/**
 * Metni üyelerin tüm cihazları için zarflar. Hiç cihaz anahtarı yoksa,
 * Web Crypto yoksa ya da zarflanacak cihaz bulunamazsa legacy düz metne döner.
 */
export async function encryptDmText(
  memberUserIds: string[],
  plaintext: string,
): Promise<SealedText> {
  if (!hasSubtle() || !isSupabaseConfigured) return legacySeal(plaintext)
  const ids = [...new Set(memberUserIds.filter((id) => typeof id === 'string' && id.length > 0))]
  if (ids.length === 0) return legacySeal(plaintext)
  try {
    const { data, error } = await supabase
      .from('dm_device_keys')
      .select('user_id, device_id, public_key')
      .in('user_id', ids)
    if (error || !data?.length) return legacySeal(plaintext)

    const ephemeral = await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveKey'],
    )
    const messageKey = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    )
    const wrapped: WrappedKeyEntry[] = []
    for (const row of data as DeviceKeyRow[]) {
      try {
        const peerPublic = await crypto.subtle.importKey(
          'jwk',
          parsePublicJwk(row.public_key),
          { name: 'ECDH', namedCurve: 'P-256' },
          false,
          [],
        )
        const kek = await crypto.subtle.deriveKey(
          { name: 'ECDH', public: peerPublic },
          ephemeral.privateKey,
          { name: 'AES-KW', length: 256 },
          false,
          ['wrapKey'],
        )
        const wrappedKey = await crypto.subtle.wrapKey('raw', messageKey, kek, 'AES-KW')
        wrapped.push({ u: row.user_id, d: row.device_id, k: b64urlEncode(wrappedKey) })
      } catch {
        // Bozuk public anahtarlı cihaz atlanır; diğerleri zarflanmaya devam eder.
      }
    }
    if (wrapped.length === 0) return legacySeal(plaintext)

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      messageKey,
      new TextEncoder().encode(plaintext),
    )
    const envelope: Envelope = {
      v: 1,
      ep: await crypto.subtle.exportKey('jwk', ephemeral.publicKey),
      iv: b64urlEncode(iv),
      ct: b64urlEncode(cipher),
      w: wrapped,
    }
    return { content: null, enc_envelope: JSON.stringify(envelope) }
  } catch {
    return legacySeal(plaintext)
  }
}

function parseEnvelope(text: string): Envelope {
  const parsed: unknown = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object') throw new Error('Geçersiz DM şifre zarfı.')
  const envelope = parsed as Partial<Envelope>
  const epOk = Boolean(envelope.ep) && typeof envelope.ep === 'object'
  if (
    envelope.v !== 1 ||
    !epOk ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.ct !== 'string' ||
    !Array.isArray(envelope.w)
  ) {
    throw new Error('Geçersiz DM şifre zarfı.')
  }
  return envelope as Envelope
}

/** Bu cihaz için sarılı anahtarı açar ve metni döner; uygun kayıt yoksa fırlatır. */
export async function decryptDmEnvelope(envelopeText: string): Promise<string> {
  if (!hasSubtle()) throw new Error('Web Crypto kullanılamıyor.')
  const envelope = parseEnvelope(envelopeText)
  const deviceId = getClientDeviceId()
  const entry = envelope.w.find(
    (item) => item && typeof item === 'object' && item.d === deviceId && typeof item.k === 'string',
  )
  if (!entry) throw new Error('Bu cihaz için sarılı anahtar yok.')
  const stored = await idbGet(deviceId)
  if (!stored) throw new Error('Bu cihazın private anahtarı yok.')
  const ephemeralPublic = await crypto.subtle.importKey(
    'jwk',
    envelope.ep,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  const kek = await crypto.subtle.deriveKey(
    { name: 'ECDH', public: ephemeralPublic },
    stored.privateKey,
    { name: 'AES-KW', length: 256 },
    false,
    ['unwrapKey'],
  )
  const messageKey = await crypto.subtle.unwrapKey(
    'raw',
    b64urlDecode(entry.k),
    kek,
    'AES-KW',
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64urlDecode(envelope.iv) },
    messageKey,
    b64urlDecode(envelope.ct),
  )
  return new TextDecoder().decode(plain)
}

// --- Kanal üyeleri -----------------------------------------------------------

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

/** Grup üyelerini dm_group_members'tan alır; yoksa dm_channels user_a/user_b çiftine düşer. */
export async function memberUserIdsForChannel(channelId: string): Promise<string[]> {
  if (!isSupabaseConfigured || !channelId) return []
  try {
    const { data, error } = await supabase
      .from('dm_group_members')
      .select('user_id')
      .eq('channel_id', channelId)
    if (!error && data?.length) {
      const ids = (data as { user_id: string }[]).map((row) => row.user_id).filter(isNonEmptyString)
      if (ids.length > 0) return [...new Set(ids)]
    }
  } catch {
    // Aşağıdaki çift yedeğine düşülür.
  }
  try {
    const { data } = await supabase
      .from('dm_channels')
      .select('user_a, user_b')
      .eq('id', channelId)
      .maybeSingle()
    const row = data as { user_a: string; user_b: string | null } | null
    if (!row) return []
    return [...new Set([row.user_a, row.user_b].filter(isNonEmptyString))]
  } catch {
    return []
  }
}
