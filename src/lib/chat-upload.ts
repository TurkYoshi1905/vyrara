import { translateCurrent } from '@/lib/preferences'
import { supabase } from '@/lib/supabase'

export const MAX_CHAT_FILE_BYTES = 10 * 1024 * 1024 // 10 MB
const BUCKET = 'chat-media'
const MAX_IMAGE_EDGE = 1920
const WEBP_QUALITY = 0.84

export class FileTooLargeError extends Error {
  readonly fileName: string
  readonly fileSize: number
  readonly maxSize: number

  constructor(fileName: string, fileSize: number, maxSize = MAX_CHAT_FILE_BYTES) {
    super(translateCurrent('libErrors.fileTooLargeNamed').replace('{name}', fileName))
    this.name = 'FileTooLargeError'
    this.fileName = fileName
    this.fileSize = fileSize
    this.maxSize = maxSize
  }
}

export interface UploadedChatAttachment {
  url: string
  name: string
  size: number
  kind: 'image' | 'file'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function optimizeStaticImage(file: File): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (file.type === 'image/gif') {
    return { blob: file, ext: 'gif', mime: 'image/gif' }
  }

  const bitmap = await createImageBitmap(file)
  try {
    const { width, height } = bitmap
    const longest = Math.max(width, height)
    const scale = longest > MAX_IMAGE_EDGE ? MAX_IMAGE_EDGE / longest : 1
    const targetW = Math.max(1, Math.round(width * scale))
    const targetH = Math.max(1, Math.round(height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return { blob: file, ext: file.name.split('.').pop() || 'png', mime: file.type }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH)

    const webp = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', WEBP_QUALITY),
    )
    if (webp && webp.type === 'image/webp' && webp.size < file.size) {
      return { blob: webp, ext: 'webp', mime: 'image/webp' }
    }
    return { blob: file, ext: file.name.split('.').pop() || 'png', mime: file.type }
  } finally {
    bitmap.close()
  }
}

function sanitizeFileName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 64)
}

export async function uploadChatAttachment(
  userId: string,
  file: File,
): Promise<UploadedChatAttachment> {
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new FileTooLargeError(file.name, file.size, MAX_CHAT_FILE_BYTES)
  }

  const isImage = file.type.startsWith('image/')
  let payload: Blob = file
  let contentType = file.type || 'application/octet-stream'
  let safeName = sanitizeFileName(file.name || 'dosya')

  if (isImage) {
    try {
      const optimized = await optimizeStaticImage(file)
      payload = optimized.blob
      contentType = optimized.mime
      const base = safeName.replace(/\.[^.]+$/, '')
      safeName = `${base}.${optimized.ext}`
    } catch {
      // Optimizasyon başarısız olursa orijinal görsel yüklenir.
    }
  }

  if (payload.size > MAX_CHAT_FILE_BYTES) {
    throw new FileTooLargeError(file.name, payload.size, MAX_CHAT_FILE_BYTES)
  }

  const storagePath = `${userId}/${Date.now()}-${safeName}`
  const { error } = await supabase.storage.from(BUCKET).upload(storagePath, payload, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath)
  return {
    url: data.publicUrl,
    name: file.name,
    size: payload.size,
    kind: isImage ? 'image' : 'file',
  }
}

export function formatAttachmentMessage(attachment: UploadedChatAttachment): string {
  if (attachment.kind === 'image') return attachment.url
  const cleanName = attachment.name.replace(/[|\]]/g, '_')
  return `[file:${cleanName}|${formatBytes(attachment.size)}](${attachment.url})`
}
