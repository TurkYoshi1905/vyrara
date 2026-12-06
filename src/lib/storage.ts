import { supabase } from '@/lib/supabase'

const BUCKET = 'avatars'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/**
 * Discord ölçüleri: profil banner'ı 680x240 = 17:6 (2x çözünürlük 1360x480),
 * avatar kare (1:1, yuvarlak gösterilir). prefix hangi hedefin kullanılacağını belirler.
 */
const CROP_TARGETS: Record<string, { width: number; height: number }> = {
  banner: { width: 1360, height: 480 },
  avatar: { width: 512, height: 512 },
}
const DEFAULT_TARGET = CROP_TARGETS.avatar
const WEBP_QUALITY = 0.86

export function validateImage(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Yalnızca JPG, PNG, WEBP veya GIF yükleyebilirsin.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Dosya en fazla 5 MB olabilir.')
  }
}

type RasterSource = ImageBitmap | HTMLImageElement

async function loadSource(file: File): Promise<RasterSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file)
    } catch {
      // Bazı tarayıcılar belirli MIME'ları createImageBitmap ile reddeder; Image deneriz.
    }
  }

  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Görsel okunamadı, lütfen farklı bir dosya deneyin.'))
    }
    image.src = objectUrl
  })
}

function sourceSize(source: RasterSource): { width: number; height: number } {
  return 'naturalWidth' in source
    ? { width: source.naturalWidth, height: source.naturalHeight }
    : { width: source.width, height: source.height }
}

function encodeWebP(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        // WebP desteklenmiyorsa toBlob sessizce PNG döndürür; orijinale düşmeyelim.
        if (!blob || blob.type !== 'image/webp') {
          reject(new Error('Görsel WebP olarak kodlanamadı.'))
          return
        }
        resolve(blob)
      },
      'image/webp',
      WEBP_QUALITY,
    )
  })
}

/** Görseli hedef orana merkezden kırpar, WebP Blob olarak döner. Hata halinde net hata fırlatır. */
export async function cropImage(file: File, prefix: string): Promise<Blob> {
  validateImage(file)
  const target = CROP_TARGETS[prefix] ?? DEFAULT_TARGET
  const source = await loadSource(file)

  try {
    const { width: sourceWidth, height: sourceHeight } = sourceSize(source)
    if (!sourceWidth || !sourceHeight) {
      throw new Error('Görsel boyutları okunamadı.')
    }

    const canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas bağlamı oluşturulamadı.')
    }

    // Hedefi tam dolduracak ölçeği bul, taşan kısmı merkezden kırp.
    const scale = Math.max(target.width / sourceWidth, target.height / sourceHeight)
    const drawWidth = sourceWidth * scale
    const drawHeight = sourceHeight * scale
    const dx = (target.width - drawWidth) / 2
    const dy = (target.height - drawHeight) / 2

    ctx.drawImage(source, 0, 0, sourceWidth, sourceHeight, dx, dy, drawWidth, drawHeight)
    return await encodeWebP(canvas)
  } finally {
    if ('close' in source) source.close()
  }
}

function uniqueSuffix(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : String(Date.now())
}

/** Önceden kırpılmış WebP Blob'unu yükler; public URL döner. */
export async function uploadCroppedBlob(
  blob: Blob,
  userId: string,
  prefix: string,
): Promise<string> {
  const path = `${userId}/${prefix}-${uniqueSuffix()}.webp`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: 'image/webp', upsert: true })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return data.publicUrl
}

/** Kullanıcı kendi klasörüne yazar; public URL döner. RLS yalnızca auth.uid() klasörüne izin verir. */
export async function uploadImage(file: File, userId: string, prefix: string): Promise<string> {
  const blob = await cropImage(file, prefix)
  return uploadCroppedBlob(blob, userId, prefix)
}
