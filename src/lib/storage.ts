import { supabase } from '@/lib/supabase'

const BUCKET = 'avatars'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export function validateImage(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Yalnızca JPG, PNG, WEBP veya GIF yükleyebilirsin.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Dosya en fazla 5 MB olabilir.')
  }
}

/** Kullanıcı kendi klasörüne yazar; public URL döner. RLS yalnızca auth.uid() klasörüne izin verir. */
export async function uploadImage(file: File, userId: string, prefix: string): Promise<string> {
  validateImage(file)
  const extension = file.name.split('.').pop()?.toLowerCase() || 'png'
  const path = `${userId}/${prefix}-${Date.now()}.${extension}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: true })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return data.publicUrl
}
