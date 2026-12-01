import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '@/lib/error-message'
import { cropImage, uploadImage } from '@/lib/storage'

interface AvatarUploadProps {
  userId: string | null
  value: string
  /**
   * Storage hedefi ve profil alanı eşleşmesi:
   * 'avatar' -> profiles.avatar_url (1:1), 'banner' -> profiles.banner_url (17:6).
   * Alan güncellemesi + refreshProfile() bu bileşenin dışında (SettingsModal) yapılır.
   */
  prefix: 'avatar' | 'banner'
  label: string
  onUploaded: (url: string) => void
}

export function AvatarUpload({ userId, value, prefix, label, onUploaded }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingPreview, setPendingPreview] = useState<string | null>(null)

  // Geçici object URL'leri sızıntıya bırakma.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  function releasePreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPendingPreview(null)
  }

  async function handleFile(file: File | undefined) {
    if (!file || !userId) return
    setBusy(true)
    setError(null)
    releasePreview()
    try {
      // Yükleme ÖNCESİ: tam olarak yüklenecek kırpılmış görselin önizlemesi.
      const cropped = await cropImage(file, prefix)
      const objectUrl = URL.createObjectURL(cropped)
      previewUrlRef.current = objectUrl
      setPendingPreview(objectUrl)

      const url = await uploadImage(file, userId, prefix)
      onUploaded(url)
      // Kalıcı public URL value'ya geçti; geçici önizlemeyi bırak.
      releasePreview()
    } catch (cause) {
      setError(errorMessage(cause, 'Dosya yüklenemedi.'))
      releasePreview()
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const previewSrc = pendingPreview ?? value

  return (
    <div className="upload-drop" data-prefix={prefix}>
      <div className="upload-drop__preview">
        {previewSrc ? (
          <img src={previewSrc} alt={`${label} önizleme`} />
        ) : (
          <i className="fa-regular fa-image" aria-hidden="true" />
        )}
      </div>
      <div className="upload-drop__body">
        <strong>{label}</strong>
        <small>
          {prefix === 'banner'
            ? '17:6 oranında kırpılır · WebP · en fazla 5 MB'
            : '1:1 kırpılır · WebP · en fazla 5 MB'}
        </small>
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
