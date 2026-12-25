import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { EmojiAddModal } from '@/components/app/EmojiAddModal'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import {
  deleteServerEmoji,
  loadServerEmojis,
  renameServerEmoji,
  SERVER_EMOJI_LIMIT,
} from '@/lib/custom-emojis'
import { loadServerMembers, recordAuditLog } from '@/lib/server-settings'
import type { CustomEmoji } from '@/types/custom-emoji'
import type { ServerMemberView } from '@/types/server-settings'
import type { Server } from '@/types/workspace'

interface ServerEmojisPanelProps {
  server: Server
  /** manage_expressions yetkisi (owner/admin/administrator dahil). */
  canEdit: boolean
}

const SOURCE_MAX_BYTES = 10 * 1024 * 1024

export function ServerEmojisPanel({ server, canEdit }: ServerEmojisPanelProps) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [emojis, setEmojis] = useState<CustomEmoji[]>([])
  const [members, setMembers] = useState<ServerMemberView[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const [nextEmojis, nextMembers] = await Promise.all([
      loadServerEmojis(server.id, true),
      loadServerMembers(server.id).catch(() => [] as ServerMemberView[]),
    ])
    setEmojis(nextEmojis)
    setMembers(nextMembers)
  }, [server.id])

  useEffect(() => {
    let active = true
    setLoading(true)
    void refresh()
      .catch((cause) => {
        if (active) setNotice({ kind: 'error', text: errorMessage(cause, 'Emojiler okunamadı.') })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refresh])

  const memberById = new Map(members.map((member) => [member.user_id, member]))
  const slotsLeft = Math.max(0, SERVER_EMOJI_LIMIT - emojis.length)
  const isFull = slotsLeft === 0

  function handleSelectFile(file: File | undefined) {
    if (!file) return
    setNotice(null)
    if (file.size > SOURCE_MAX_BYTES) {
      setNotice({ kind: 'error', text: 'Kaynak görsel en fazla 10 MB olabilir.' })
    } else if (!file.type.startsWith('image/')) {
      setNotice({ kind: 'error', text: 'Yalnızca görsel dosyası seçebilirsin.' })
    } else {
      setPendingFile(file)
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleUploaded(emoji: CustomEmoji) {
    try {
      await refresh()
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: errorMessage(cause, `:${emoji.name}: eklendi ancak liste yenilenemedi.`),
      })
      return
    }
    await recordAuditLog({
      serverId: server.id,
      actorId: user?.id,
      action: 'emoji.create',
      category: 'emoji',
      targetLabel: `:${emoji.name}:`,
    })
    setNotice({ kind: 'ok', text: `:${emoji.name}: eklendi.` })
  }

  async function handleRenameSave(emoji: CustomEmoji) {
    const clean = renameValue.trim().toLowerCase()
    if (busyKey) return
    if (!/^[a-z0-9_]{2,32}$/.test(clean)) {
      setNotice({ kind: 'error', text: 'Emoji adı 2-32 karakter; küçük harf, rakam ve alt çizgi olabilir.' })
      return
    }
    if (clean === emoji.name) {
      setRenamingId(null)
      return
    }
    setBusyKey(`rename:${emoji.id}`)
    setNotice(null)
    try {
      await renameServerEmoji(emoji.id, clean)
      setRenamingId(null)
      await refresh()
      await recordAuditLog({
        serverId: server.id,
        actorId: user?.id,
        action: 'emoji.rename',
        category: 'emoji',
        targetLabel: `:${emoji.name}:`,
        details: { name: `:${clean}:` },
      })
      setNotice({ kind: 'ok', text: `Emoji adı :${clean}: oldu.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Emoji adı kaydedilemedi.') })
    } finally {
      setBusyKey(null)
    }
  }

  async function handleDelete(emoji: CustomEmoji) {
    if (busyKey) return
    setBusyKey(`delete:${emoji.id}`)
    setNotice(null)
    try {
      await deleteServerEmoji(emoji)
      setDeleteConfirmId(null)
      await refresh()
      await recordAuditLog({
        serverId: server.id,
        actorId: user?.id,
        action: 'emoji.delete',
        category: 'emoji',
        targetLabel: `:${emoji.name}:`,
      })
      setNotice({ kind: 'ok', text: `:${emoji.name}: silindi.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Emoji silinemedi.') })
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <section className="settings-section server-emojis-panel">
      <div className="server-emojis-panel__head">
        <div>
          <h3>{t('emojis.title')}</h3>
          <p className="settings-lead">{t('emojis.lead')}</p>
        </div>
        {canEdit && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="visually-hidden"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              aria-label="Emoji görseli seç"
              onChange={(event) => handleSelectFile(event.target.files?.[0])}
            />
            <button
              type="button"
              className="btn btn--primary"
              disabled={isFull}
              onClick={() => fileInputRef.current?.click()}
            >
              <i className="fa-solid fa-upload" aria-hidden="true" /> {t('emojis.upload')}
            </button>
          </>
        )}
      </div>

      <p className="settings-footnote">
        {emojis.length} / {SERVER_EMOJI_LIMIT} kullanıldı — {slotsLeft} açık yuva
        {isFull && canEdit ? ' (limit doldu)' : ''}
      </p>

      {notice && (
        <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <p className="settings-footnote">Emojiler yükleniyor…</p>
      ) : emojis.length === 0 ? (
        <p className="settings-footnote">
          Henüz özel emoji yok. {canEdit ? 'İlk emojiyi ekle.' : ''}
        </p>
      ) : (
        <div className="settings-member-list">
          {emojis.map((emoji) => {
            const creator = emoji.created_by ? memberById.get(emoji.created_by) : undefined
            const isRenaming = renamingId === emoji.id
            const isConfirmingDelete = deleteConfirmId === emoji.id
            return (
              <div key={emoji.id} className="settings-member-row server-emojis-panel__row">
                <img
                  className="server-emojis-panel__thumb"
                  src={emoji.image_url}
                  alt={`:${emoji.name}:`}
                  width={32}
                  height={32}
                  loading="lazy"
                />
                <div className="settings-member__names">
                  {isRenaming && canEdit ? (
                    <span className="server-emojis-panel__rename">
                      <input
                        value={renameValue}
                        maxLength={32}
                        autoComplete="off"
                        aria-label="Yeni emoji adı"
                        onChange={(event) => setRenameValue(event.target.value.toLowerCase())}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') void handleRenameSave(emoji)
                          if (event.key === 'Escape') setRenamingId(null)
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn--primary server-emojis-panel__mini"
                        disabled={busyKey !== null}
                        onClick={() => void handleRenameSave(emoji)}
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost server-emojis-panel__mini"
                        disabled={busyKey !== null}
                        onClick={() => setRenamingId(null)}
                      >
                        Vazgeç
                      </button>
                    </span>
                  ) : (
                    <strong>:{emoji.name}:</strong>
                  )}
                  <small>
                    {creator ? (
                      <span className="server-emojis-panel__creator">
                        <Avatar src={creator.avatar_url} name={creator.display_name} size={16} />@
                        {creator.username} tarafından eklendi
                      </span>
                    ) : (
                      'Bilinmeyen üye tarafından eklendi'
                    )}
                  </small>
                </div>
                {canEdit && !isRenaming && (
                  isConfirmingDelete ? (
                    <span className="server-emojis-panel__actions">
                      <button
                        type="button"
                        className="btn btn--danger server-emojis-panel__mini"
                        disabled={busyKey !== null}
                        onClick={() => void handleDelete(emoji)}
                      >
                        {busyKey === `delete:${emoji.id}` ? 'Siliniyor…' : 'Evet, sil'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost server-emojis-panel__mini"
                        disabled={busyKey !== null}
                        onClick={() => setDeleteConfirmId(null)}
                      >
                        Vazgeç
                      </button>
                    </span>
                  ) : (
                    <span className="server-emojis-panel__actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`:${emoji.name}: adını düzenle`}
                        onClick={() => {
                          setRenamingId(emoji.id)
                          setRenameValue(emoji.name)
                          setDeleteConfirmId(null)
                        }}
                      >
                        <i className="fa-solid fa-pen" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--danger"
                        aria-label={`:${emoji.name}: emojisini sil`}
                        onClick={() => setDeleteConfirmId(emoji.id)}
                      >
                        <i className="fa-solid fa-trash-can" aria-hidden="true" />
                      </button>
                    </span>
                  )
                )}
              </div>
            )
          })}
        </div>
      )}

      {pendingFile && user && (
        <EmojiAddModal
          file={pendingFile}
          server={server}
          userId={user.id}
          usedSlots={emojis.length}
          existingNames={emojis.map((emoji) => emoji.name)}
          onClose={() => setPendingFile(null)}
          onUploaded={(emoji) => {
            setPendingFile(null)
            void handleUploaded(emoji)
          }}
        />
      )}
    </section>
  )
}
