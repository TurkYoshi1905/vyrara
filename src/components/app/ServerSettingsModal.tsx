import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { errorMessage } from '@/lib/error-message'
import {
  createCategory,
  createChannel,
  deleteCategory,
  deleteChannel,
  loadServerMembers,
  removeMember,
  updateCategory,
  updateChannel,
  updateMemberRole,
  updateServer,
} from '@/lib/server-settings'
import type { ServerMemberView } from '@/types/server-settings'
import type { Channel, ChannelCategory, Server } from '@/types/workspace'

type Tab = 'general' | 'channels' | 'members' | 'roles'

const TABS: Array<{ key: Tab; label: string; icon: string }> = [
  { key: 'general', label: 'Genel', icon: 'fa-sliders' },
  { key: 'channels', label: 'Kanallar', icon: 'fa-hashtag' },
  { key: 'members', label: 'Üyeler', icon: 'fa-users' },
  { key: 'roles', label: 'Roller', icon: 'fa-shield-halved' },
]

interface ServerSettingsModalProps {
  open: boolean
  onClose: () => void
  server: Server | null
  channels: Channel[]
  categories: ChannelCategory[]
  canManage: boolean
  onChanged: () => void
  onDeleteServer: () => void
}

export function ServerSettingsModal({
  open,
  onClose,
  server,
  channels,
  categories,
  canManage,
  onChanged,
  onDeleteServer,
}: ServerSettingsModalProps) {
  const [tab, setTab] = useState<Tab>('general')
  const [name, setName] = useState(server?.name ?? '')
  const [description, setDescription] = useState(server?.description ?? '')
  const [iconUrl, setIconUrl] = useState(server?.icon_url ?? '')
  const [members, setMembers] = useState<ServerMemberView[]>([])
  const [newName, setNewName] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newKind, setNewKind] = useState<'text' | 'voice'>('text')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!open || !server) return
    setName(server.name)
    setDescription(server.description ?? '')
    setIconUrl(server.icon_url ?? '')
    setTab('general')
    setNotice(null)
    void loadServerMembers(server.id)
      .then(setMembers)
      .catch((cause) =>
        setNotice({ kind: 'error', text: errorMessage(cause, 'Üyeler okunamadı.') }),
      )
  }, [open, server])

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true)
    setNotice(null)
    try {
      await action()
      onChanged()
      setNotice({ kind: 'ok', text: success })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'İşlem tamamlanamadı.') })
    } finally {
      setBusy(false)
    }
  }

  if (!canManage) {
    return (
      <Overlay
        open={open}
        onClose={onClose}
        labelledBy="server-settings-title"
        className="settings-modal"
      >
        <header className="modal-head">
          <div>
            <span className="auth-eyebrow">// SUNUCU AYARLARI</span>
            <h2 id="server-settings-title">Bu kapı kapalı.</h2>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <div className="modal-body">
          <p className="modal-lead">Sunucuyu yalnızca sahibi ve yöneticileri düzenleyebilir.</p>
        </div>
      </Overlay>
    )
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="server-settings-title"
      className="settings-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">// SUNUCU AYARLARI</span>
          <h2 id="server-settings-title">{server?.name ?? 'Sunucu'}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Sunucu ayarları bölümleri">
          {TABS.map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setNotice(null)
              }}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {notice && (
            <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
              <i
                className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
                aria-hidden="true"
              />
              <span>{notice.text}</span>
            </div>
          )}

          {tab === 'general' && (
            <section className="settings-section">
              <h3>Sunucu kimliği</h3>
              <p className="settings-lead">Ad, açıklama ve ikon bunu senin sunucun yapar.</p>
              <label className="field">
                <span className="field__label">Sunucu adı</span>
                <span className="field__control">
                  <i className="fa-solid fa-layer-group" aria-hidden="true" />
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                </span>
              </label>
              <label className="field">
                <span className="field__label">Açıklama</span>
                <span className="field__control">
                  <i className="fa-regular fa-message" aria-hidden="true" />
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Bu sunucu ne hakkında?"
                    maxLength={200}
                  />
                </span>
              </label>
              <label className="field">
                <span className="field__label">İkon bağlantısı</span>
                <span className="field__control">
                  <i className="fa-regular fa-image" aria-hidden="true" />
                  <input
                    value={iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </span>
              </label>
              <button
                className="btn btn--primary settings-action"
                type="button"
                disabled={busy || !server || name.trim().length < 2}
                onClick={() =>
                  void run(
                    () =>
                      updateServer(server!.id, {
                        name: name.trim(),
                        description: description.trim() || null,
                        icon_url: iconUrl.trim() || null,
                      }),
                    'Sunucu güncellendi.',
                  )
                }
              >
                <i className="fa-solid fa-check" aria-hidden="true" /> Değişiklikleri kaydet
              </button>

              <div className="settings-danger-zone">
                <div>
                  <strong>Sunucuyu sil</strong>
                  <small>Kanallar, mesajlar ve üyelikler kalıcı olarak gider.</small>
                </div>
                <button className="btn btn--danger" type="button" onClick={onDeleteServer}>
                  <i className="fa-solid fa-trash" aria-hidden="true" /> Sunucuyu sil
                </button>
              </div>
            </section>
          )}

          {tab === 'channels' && (
            <section className="settings-section">
              <h3>Kanallar</h3>
              <p className="settings-lead">Kategori kur, kanal aç, adını değiştir veya kaldır.</p>

              <div className="settings-category-list">
                {categories.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    busy={busy}
                    onSave={(name) =>
                      void run(() => updateCategory(category.id, name), 'Kategori güncellendi.')
                    }
                    onDelete={() =>
                      void run(() => deleteCategory(category.id), 'Kategori silindi.')
                    }
                  />
                ))}
                {categories.length === 0 && (
                  <p className="settings-footnote">Henüz kategori yok.</p>
                )}
              </div>

              <div className="settings-new-channel">
                <span className="field__label">Yeni kategori</span>
                <div className="settings-new-channel__row">
                  <span className="field__control">
                    <i className="fa-solid fa-folder" aria-hidden="true" />
                    <input
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Örneğin: PROJELER"
                      maxLength={40}
                    />
                  </span>
                  <button
                    className="btn btn--ghost"
                    type="button"
                    disabled={busy || !server || newCategoryName.trim().length < 2}
                    onClick={() =>
                      void run(async () => {
                        if (!server) return
                        await createCategory(server.id, newCategoryName)
                        setNewCategoryName('')
                      }, 'Kategori kuruldu.')
                    }
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" /> Ekle
                  </button>
                </div>
              </div>

              <h4 className="settings-subhead">Kanallar</h4>
              <div className="settings-channel-list">
                {channels.map((channel) => (
                  <ChannelRow
                    key={channel.id}
                    channel={channel}
                    busy={busy}
                    onSave={(patch) =>
                      void run(() => updateChannel(channel.id, patch), 'Kanal güncellendi.')
                    }
                    onDelete={() => void run(() => deleteChannel(channel.id), 'Kanal silindi.')}
                  />
                ))}
                {channels.length === 0 && <p className="settings-footnote">Henüz kanal yok.</p>}
              </div>

              <div className="settings-new-channel">
                <span className="field__label">Yeni kanal</span>
                <div className="settings-new-channel__row">
                  <span className="field__control">
                    <i className="fa-solid fa-hashtag" aria-hidden="true" />
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value.toLowerCase())}
                      placeholder="kanal-adi"
                      maxLength={40}
                    />
                  </span>
                  <select
                    className="settings-select"
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as 'text' | 'voice')}
                    aria-label="Kanal türü"
                  >
                    <option value="text">Yazılı</option>
                    <option value="voice">Sesli</option>
                  </select>
                  <button
                    className="btn btn--ghost"
                    type="button"
                    disabled={busy || !server || newName.trim().length < 2}
                    onClick={() =>
                      void run(async () => {
                        if (!server) return
                        await createChannel(server.id, {
                          name: newName,
                          kind: newKind,
                          topic: null,
                        })
                        setNewName('')
                      }, 'Kanal açıldı.')
                    }
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" /> Ekle
                  </button>
                </div>
              </div>
            </section>
          )}

          {tab === 'members' && (
            <section className="settings-section">
              <h3>Üyeler</h3>
              <p className="settings-lead">Rolleri düzenle veya üyeyi çıkar.</p>
              <div className="settings-member-list">
                {members.map((member) => (
                  <div key={member.user_id} className="settings-member-row">
                    <span className={`settings-member__avatar status-${member.status}`}>
                      {member.display_name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="settings-member__names">
                      <strong>{member.display_name}</strong>
                      <small>@{member.username}</small>
                    </span>
                    <select
                      className="settings-select"
                      value={member.role}
                      disabled={busy || member.role === 'owner'}
                      aria-label={`${member.display_name} rolü`}
                      onChange={(e) =>
                        void run(
                          () =>
                            updateMemberRole(
                              server!.id,
                              member.user_id,
                              e.target.value as ServerMemberView['role'],
                            ),
                          'Rol güncellendi.',
                        )
                      }
                    >
                      <option value="owner">Sahip</option>
                      <option value="admin">Yönetici</option>
                      <option value="member">Üye</option>
                    </select>
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      title="Üyeyi çıkar"
                      aria-label={`${member.display_name} üyeyi çıkar`}
                      disabled={busy || member.role === 'owner'}
                      onClick={() =>
                        void run(() => removeMember(server!.id, member.user_id), 'Üye çıkarıldı.')
                      }
                    >
                      <i className="fa-solid fa-user-xmark" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {members.length === 0 && <p className="settings-footnote">Üye bulunamadı.</p>}
              </div>
            </section>
          )}

          {tab === 'roles' && (
            <section className="settings-section">
              <h3>Roller</h3>
              <p className="settings-lead">Yetkiler sade ve net: kim ne yapabilir?</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>Sahip</span>
                  <strong>Her şeyi düzenler, sunucuyu siler</strong>
                </div>
                <div className="settings-row">
                  <span>Yönetici</span>
                  <strong>Kanal ve üye yönetir</strong>
                </div>
                <div className="settings-row">
                  <span>Üye</span>
                  <strong>Kanalları okur, mesaj yazar</strong>
                </div>
              </div>
              <p className="settings-footnote">
                Rol değişiklikleri Üyeler sekmesinden; güvenlik Supabase RLS ile korunur.
              </p>
            </section>
          )}
        </div>
      </div>
    </Overlay>
  )
}

interface ChannelRowProps {
  channel: Channel
  busy: boolean
  onSave: (patch: Partial<Pick<Channel, 'name' | 'topic'>>) => void
  onDelete: () => void
}

interface CategoryRowProps {
  category: ChannelCategory
  busy: boolean
  onSave: (name: string) => void
  onDelete: () => void
}

function CategoryRow({ category, busy, onSave, onDelete }: CategoryRowProps) {
  const [name, setName] = useState(category.name)
  return (
    <div className="settings-channel-row">
      <span className="settings-channel-row__kind">
        <i className="fa-solid fa-folder" aria-hidden="true" />
      </span>
      <input
        className="settings-inline-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label="Kategori adı"
        maxLength={40}
      />
      <button
        className="icon-button"
        type="button"
        title="Kaydet"
        aria-label="Kategoriyi kaydet"
        disabled={busy}
        onClick={() => onSave(name.trim())}
      >
        <i className="fa-solid fa-check" aria-hidden="true" />
      </button>
      <button
        className="icon-button icon-button--danger"
        type="button"
        title="Sil"
        aria-label="Kategoriyi sil"
        disabled={busy}
        onClick={onDelete}
      >
        <i className="fa-solid fa-trash" aria-hidden="true" />
      </button>
    </div>
  )
}

function ChannelRow({ channel, busy, onSave, onDelete }: ChannelRowProps) {
  const [name, setName] = useState(channel.name)
  const [topic, setTopic] = useState(channel.topic ?? '')

  return (
    <div className="settings-channel-row">
      <span className="settings-channel-row__kind">
        <i
          className={`fa-solid ${channel.kind === 'voice' ? 'fa-volume-high' : 'fa-hashtag'}`}
          aria-hidden="true"
        />
      </span>
      <input
        className="settings-inline-input"
        value={name}
        onChange={(e) => setName(e.target.value.toLowerCase())}
        aria-label="Kanal adı"
        maxLength={40}
      />
      <input
        className="settings-inline-input settings-inline-input--topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="Konu"
        aria-label="Kanal konusu"
        maxLength={120}
      />
      <button
        className="icon-button"
        type="button"
        title="Kaydet"
        aria-label="Kanalı kaydet"
        disabled={busy}
        onClick={() => onSave({ name: name.trim(), topic: topic.trim() || null })}
      >
        <i className="fa-solid fa-check" aria-hidden="true" />
      </button>
      <button
        className="icon-button icon-button--danger"
        type="button"
        title="Sil"
        aria-label="Kanalı sil"
        disabled={busy}
        onClick={onDelete}
      >
        <i className="fa-solid fa-trash" aria-hidden="true" />
      </button>
    </div>
  )
}
