import { useEffect, useRef, useState } from 'react'
import { ImageCropModal } from '@/components/ui/ImageCropModal'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { uploadCroppedBlob, validateImage } from '@/lib/storage'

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
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingPreview, setPendingPreview] = useState<string | null>(null)
  const [cropFile, setCropFile] = useState<File | null>(null)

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

  function handleSelectFile(file: File | undefined) {
    if (!file || !userId) return
    setError(null)
    try {
      validateImage(file)
      setCropFile(file)
    } catch (cause) {
      setError(errorMessage(cause, t('upload.fileFailed')))
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleCroppedConfirm(blob: Blob) {
    if (!userId) return
    setBusy(true)
    setError(null)
    releasePreview()
    try {
      const objectUrl = URL.createObjectURL(blob)
      previewUrlRef.current = objectUrl
      setPendingPreview(objectUrl)

      const url = await uploadCroppedBlob(blob, userId, prefix)
      onUploaded(url)
      setCropFile(null)
      releasePreview()
    } catch (cause) {
      setError(errorMessage(cause, t('common.uploadFailed')))
      releasePreview()
    } finally {
      setBusy(false)
    }
  }

  const previewSrc = pendingPreview ?? value

  return (
    <>
      <div className="upload-drop" data-prefix={prefix}>
        <div className="upload-drop__preview">
          {previewSrc ? (
            <img src={previewSrc} alt={t('upload.previewAlt').replace('{label}', label)} />
          ) : (
            <i className="fa-regular fa-image" aria-hidden="true" />
          )}
        </div>
        <div className="upload-drop__body">
          <strong>{label}</strong>
          <small>
            {prefix === 'banner' ? t('upload.cropWide') : t('upload.cropSquare')}
          </small>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            aria-label={t('upload.chooseAria').replace('{label}', label)}
            onChange={(event) => handleSelectFile(event.target.files?.[0])}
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
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {t('upload.uploading')}
              </>
            ) : (
              <>
                <i className="fa-solid fa-upload" aria-hidden="true" /> {t('upload.chooseFile')}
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

      <ImageCropModal
        file={cropFile}
        prefix={prefix}
        busy={busy}
        onCancel={() => setCropFile(null)}
        onConfirm={(blob) => void handleCroppedConfirm(blob)}
      />
    </>
  )
}
