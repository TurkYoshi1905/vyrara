import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { errorMessage } from '@/lib/error-message'
import { createCategory, createChannel } from '@/lib/server-settings'
import type { ChannelCategory } from '@/types/workspace'

interface CreateChannelModalProps {
  open: boolean
  onClose: () => void
  serverId: string | null
  categories: ChannelCategory[]
  presetCategoryId: string | null
  onChanged: () => void
}

export function CreateChannelModal({
  open,
  onClose,
  serverId,
  categories,
  presetCategoryId,
  onChanged,
}: CreateChannelModalProps) {
  const [mode, setMode] = useState<'channel' | 'category'>('channel')
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'text' | 'voice'>('text')
  const [categoryId, setCategoryId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setMode('channel')
    setName('')
    setKind('text')
    setCategoryId(presetCategoryId ?? '')
    setError(null)
  }, [open, presetCategoryId])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!serverId) return
    setBusy(true)
    setError(null)
    try {
      if (mode === 'category') {
        await createCategory(serverId, name)
      } else {
        await createChannel(serverId, { name, kind, topic: null }, categoryId || null)
      }
      onChanged()
      setName('')
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, 'İşlem tamamlanamadı.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="create-channel-title"
      className="small-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// YENİ</span>
          <h2 id="create-channel-title">{mode === 'channel' ? 'Kanal aç.' : 'Kategori kur.'}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="create-tab-row">
        <button
          className={mode === 'channel' ? 'is-active' : ''}
          type="button"
          onClick={() => setMode('channel')}
        >
          <i className="fa-solid fa-hashtag" aria-hidden="true" /> Kanal
        </button>
        <button
          className={mode === 'category' ? 'is-active' : ''}
          type="button"
          onClick={() => setMode('category')}
        >
          <i className="fa-solid fa-folder" aria-hidden="true" /> Kategori
        </button>
      </div>

      <form className="modal-body" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <label className="field">
          <span className="field__label">{mode === 'channel' ? 'Kanal adı' : 'Kategori adı'}</span>
          <span className="field__control">
            <i
              className={`fa-solid ${mode === 'channel' ? 'fa-hashtag' : 'fa-folder'}`}
              aria-hidden="true"
            />
            <input
              value={name}
              onChange={(event) =>
                setName(mode === 'channel' ? event.target.value.toLowerCase() : event.target.value)
              }
              placeholder={mode === 'channel' ? 'kanal-adi' : 'Örneğin: PROJELER'}
              maxLength={40}
              minLength={2}
              required
              autoFocus
            />
          </span>
        </label>

        {mode === 'channel' && (
          <>
            <div className="field">
              <span className="field__label">Tür</span>
              <div className="create-kind-row">
                <button
                  className={kind === 'text' ? 'is-active' : ''}
                  type="button"
                  onClick={() => setKind('text')}
                >
                  <i className="fa-solid fa-hashtag" aria-hidden="true" /> Yazılı
                </button>
                <button
                  className={kind === 'voice' ? 'is-active' : ''}
                  type="button"
                  onClick={() => setKind('voice')}
                >
                  <i className="fa-solid fa-volume-high" aria-hidden="true" /> Sesli
                </button>
              </div>
            </div>

            {categories.length > 0 && (
              <label className="field">
                <span className="field__label">Kategori</span>
                <select
                  className="settings-select"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  <option value="">Kategorisiz</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose}>
            Vazgeç
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={busy || name.trim().length < 2}
          >
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Oluşturuluyor
              </>
            ) : (
              <>
                Oluştur <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </Overlay>
  )
}
