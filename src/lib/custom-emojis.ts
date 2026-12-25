import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { CustomEmoji } from '@/types/custom-emoji'

export const SERVER_EMOJI_LIMIT = 50
const BUCKET = 'server-emojis'
const CACHE_TTL = 30_000
const cache = new Map<string, { at: number; data: CustomEmoji[] }>()

export function invalidateServerEmojis(serverId?: string) {
  if (serverId) cache.delete(serverId)
  else cache.clear()
}

function requireConfigured() {
  if (!isSupabaseConfigured) throw new Error('Emoji işlemleri için Supabase bağlantısı gerekli.')
}

export async function loadServerEmojis(
  serverId: string,
  force = false,
): Promise<CustomEmoji[]> {
  if (!isSupabaseConfigured || !serverId) return []
  const cached = cache.get(serverId)
  if (!force && cached && Date.now() - cached.at < CACHE_TTL) return cached.data

  const { data, error } = await supabase
    .from('server_emojis')
    .select('id, server_id, name, storage_path, image_url, created_by, created_at')
    .eq('server_id', serverId)
    .order('created_at', { ascending: true })
    .limit(SERVER_EMOJI_LIMIT)
  if (error) throw error
  const rows = (data ?? []) as CustomEmoji[]
  cache.set(serverId, { at: Date.now(), data: rows })
  return rows
}

function mapEmojiWriteError(error: { code?: string; message?: string }): Error {
  if (error.code === '23505') {
    return new Error('Bu emoji adı bu sunucuda zaten kullanılıyor.')
  }
  if (error.message?.includes('Sunucu emoji limiti doldu')) {
    return new Error('Sunucunun 50 emoji limiti doldu.')
  }
  return new Error(error.message || 'Emoji kaydedilemedi.')
}

export async function createServerEmoji(
  serverId: string,
  userId: string,
  pngBlob: Blob,
  name: string,
): Promise<CustomEmoji> {
  requireConfigured()
  const clean = name.trim().toLowerCase()
  if (!/^[a-z0-9_]{2,32}$/.test(clean)) {
    throw new Error('Emoji adı 2-32 karakter; küçük harf, rakam ve alt çizgi olabilir.')
  }
  if (pngBlob.size > 256 * 1024) {
    throw new Error('Emoji görseli 256 KB sınırını aşıyor.')
  }

  const id = crypto.randomUUID()
  const storagePath = `${serverId}/${id}.png`

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, pngBlob, {
    contentType: 'image/png',
    upsert: false,
    cacheControl: '31536000',
  })
  if (uploadError) throw uploadError

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath)
  const row = {
    id,
    server_id: serverId,
    name: clean,
    storage_path: storagePath,
    image_url: data.publicUrl,
    created_by: userId,
  }

  const { data: inserted, error: insertError } = await supabase
    .from('server_emojis')
    .insert(row)
    .select('id, server_id, name, storage_path, image_url, created_by, created_at')
    .single()

  if (insertError) {
    // Telafi: DB kaydı oluşmadıysa storage objesi yetim kalmasın.
    const { error: removeError } = await supabase.storage.from(BUCKET).remove([storagePath])
    if (removeError) {
      console.error(
        '[Vyrara] Yetim emoji dosyası temizlenemedi:',
        storagePath,
        removeError.message,
      )
    }
    throw mapEmojiWriteError(insertError)
  }

  invalidateServerEmojis(serverId)
  return inserted as CustomEmoji
}

export async function renameServerEmoji(emojiId: string, name: string): Promise<void> {
  requireConfigured()
  const clean = name.trim().toLowerCase()
  if (!/^[a-z0-9_]{2,32}$/.test(clean)) {
    throw new Error('Emoji adı 2-32 karakter; küçük harf, rakam ve alt çizgi olabilir.')
  }
  const { data, error } = await supabase
    .from('server_emojis')
    .update({ name: clean })
    .eq('id', emojiId)
    .select('id')
  if (error) throw mapEmojiWriteError(error)
  if (!data || data.length === 0) {
    throw new Error('Emoji bulunamadı veya yeniden adlandırma yetkin yok.')
  }
}

export async function deleteServerEmoji(emoji: CustomEmoji): Promise<void> {
  requireConfigured()
  const { data, error } = await supabase
    .from('server_emojis')
    .delete()
    .eq('id', emoji.id)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) {
    throw new Error('Emoji bulunamadı veya silme yetkin yok.')
  }
  invalidateServerEmojis(emoji.server_id)
  // Satır silindi; dosya yetim kalırsa görünmez olur, hata kullanıcı akışını bloklamaz.
  const { error: storageError } = await supabase.storage.from(BUCKET).remove([emoji.storage_path])
  if (storageError) {
    console.error(
      '[Vyrara] Emoji dosyası silinemedi (yetim dosya kalabilir):',
      emoji.storage_path,
      storageError.message,
    )
  }
}

export function subscribeServerEmojis(
  serverId: string,
  onChange: () => void,
): () => void {
  if (!isSupabaseConfigured || !serverId) return () => undefined
  const channel = supabase
    .channel(`vyrara-server-emojis:${serverId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'server_emojis',
        filter: `server_id=eq.${serverId}`,
      },
      () => {
        invalidateServerEmojis(serverId)
        onChange()
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
