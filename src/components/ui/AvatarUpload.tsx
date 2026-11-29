import { useRef, useState } from 'react'
import { errorMessage } from '@/lib/error-message'
import { uploadImage } from '@/lib/storage'

interface AvatarUploadProps {
  userId: string | null
  value: string
  prefix: string
  label: string
  onUploaded: (url: string) => void
}

export function AvatarUpload({ userId, value, prefix, label, onUploaded }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file || !userId) return
    setBusy(true)
    setError(null)
    try {
      const url = await uploadImage(file, userId, prefix)
      onUploaded(url)
    } catch (cause) {
      setError(errorMessage(cause, 'Dosya yüklenemedi.'))
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="upload-drop">
      <div className="upload-drop__preview">
        {value ? (
          <img src={value} alt={`${label} önizleme`} />
        ) : (
          <i className="fa-regular fa-image" aria-hidden="true" />
        )}
      </div>
      <div className="upload-drop__body">
        <strong>{label}</strong>
        <small>JPG, PNG, WEBP veya GIF · en fazla 5 MB</small>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          aria-label={`${label} dosyası seç`}
          onChange={(event) => void handleFile(event.target.files?.[0])}
          hidden
        />
        <button
          className="btn btn--ghost upload-button"
          type="button"
          disabled={busy || !userId}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Yükleniyor
            </>
          ) : (
            <>
              <i className="fa-solid fa-upload" aria-hidden="true" /> Bilgisayardan seç
            </>
          )}
        </button>
        {error && (
          <span className="upload-drop__error" role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}
