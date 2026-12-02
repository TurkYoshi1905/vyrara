import { useEffect, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { AvatarUpload } from '@/components/ui/AvatarUpload'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { errorMessage } from '@/lib/error-message'
import {
  assignRoleToMember,
  createCategory,
  createChannel,
  createServerRole,
  deleteCategory,
  deleteChannel,
  deleteServerRole,
  loadServerMemberRoles,
  loadServerMembers,
  loadServerRoles,
  removeMember,
  revokeRoleFromMember,
  updateCategory,
  updateChannel,
  updateMemberRole,
  updateServer,
  updateServerRole,
} from '@/lib/server-settings'
import type {
  CustomRole,
  RolePermission,
  ServerMemberRole,
  ServerMemberView,
} from '@/types/server-settings'
import type { Channel, ChannelCategory, Server } from '@/types/workspace'

type Tab = 'general' | 'channels' | 'members' | 'roles'

const TABS: Array<{ key: Tab; label: string; icon: string }> = [
  { key: 'general', label: 'Genel', icon: 'fa-sliders' },
  { key: 'channels', label: 'Kanallar', icon: 'fa-hashtag' },
  { key: 'members', label: 'Üyeler', icon: 'fa-users' },
  { key: 'roles', label: 'Roller', icon: 'fa-shield-halved' },
]

const ROLE_COLORS = [
  '#5865F2',
  '#3B82F6',
  '#22C55E',
  '#EAB308',
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#A855F7',
  '#14B8A6',
]

const PERMISSION_LABELS: Array<{ key: RolePermission; label: string }> = [
  { key: 'manage_channels', label: 'Kanalları yönet' },
  { key: 'manage_roles', label: 'Rolleri yönet' },
  { key: 'manage_messages', label: 'Mesajları yönet' },
  { key: 'kick_members', label: 'Üyeleri çıkar' },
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
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('general')
  const [name, setName] = useState(server?.name ?? '')
  const [description, setDescription] = useState(server?.description ?? '')
  const [iconUrl, setIconUrl] = useState(server?.icon_url ?? '')
  const [members, setMembers] = useState<ServerMemberView[]>([])
  const [roles, setRoles] = useState<CustomRole[]>([])
  const [memberRoles, setMemberRoles] = useState<ServerMemberRole[]>([])
  const [newName, setNewName] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newKind, setNewKind] = useState<'text' | 'voice'>('text')
  const [newRoleName, setNewRoleName] = useState('')
  const [newRoleColor, setNewRoleColor] = useState(ROLE_COLORS[0])
  const [newRolePerms, setNewRolePerms] = useState<RolePermission[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const serverId = server?.id ?? null

  useEffect(() => {
    if (!open || !serverId) return
    setTab('general')
    setNotice(null)
  }, [open, serverId])

  useEffect(() => {
    if (!open || !server) return
    setName(server.name)
    setDescription(server.description ?? '')
    setIconUrl(server.icon_url ?? '')
  }, [open, server])

  useEffect(() => {
    if (!open || !serverId) return
    let active = true
    void Promise.all([
      loadServerMembers(serverId),
      loadServerRoles(serverId),
      loadServerMemberRoles(serverId),
    ])
      .then(([nextMembers, nextRoles, nextMemberRoles]) => {
        if (!active) return
        setMembers(nextMembers)
        setRoles(nextRoles)
        setMemberRoles(nextMemberRoles)
      })
      .catch((cause) => {
        if (active) {
          setNotice({ kind: 'error', text: errorMessage(cause, 'Sunucu verileri okunamadı.') })
        }
      })
    return () => {
      active = false
    }
  }, [open, serverId])

  async function refreshRolesAndMembers(id: string) {
    const [nextMembers, nextRoles, nextMemberRoles] = await Promise.all([
      loadServerMembers(id),
      loadServerRoles(id),
      loadServerMemberRoles(id),
    ])
    setMembers(nextMembers)
    setRoles(nextRoles)
    setMemberRoles(nextMemberRoles)
  }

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

  function toggleNewRolePerm(perm: RolePermission) {
    setNewRolePerms((current) =>
      current.includes(perm) ? current.filter((item) => item !== perm) : [...current, perm],
    )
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
      className="settings-modal server-settings-modal"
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
              <p className="settings-lead">
                Bilgisayarından sunucu resmi yükleyebilir veya bilgilerini güncelleyebilirsin;
                değişiklikler tüm üyelere canlı yansır.
              </p>

              <AvatarUpload
                userId={user?.id ?? null}
                value={iconUrl}
                prefix="avatar"
                label="Sunucu ikonu (PC'den yükle)"
                onUploaded={(url) => {
                  setIconUrl(url)
                  if (!server) return
                  void run(
                    () =>
                      updateServer(server.id, {
                        name: name.trim() || server.name,
                        description: description.trim() || null,
                        icon_url: url,
                      }),
                    'Sunucu ikonu güncellendi ve canlı yayınlandı.',
                  )
                }}
              />

              <label className="field">
                <span className="field__label">Sunucu adı</span>
                <span className="field__control">
                  <i className="fa-solid fa-server" aria-hidden="true" />
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={80}
                  />
                </span>
              </label>

              <label className="field">
                <span className="field__label">Açıklama</span>
                <textarea
                  className="profile-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={200}
                  rows={2}
                  placeholder="Bu sunucu ne hakkında?"
                />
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
                <i className="fa-solid fa-check" aria-hidden="true" /> Kaydet
              </button>

              <div className="settings-danger-zone">
                <h4>Tehlikeli Bölge</h4>
                <p className="settings-footnote">
                  Sunucuyu silmek tüm kanalları, mesajları ve davetleri kalıcı olarak kaldırır.
                </p>
                <button
                  className="btn btn--danger"
                  type="button"
                  disabled={busy || !server}
                  onClick={onDeleteServer}
                >
                  <i className="fa-solid fa-trash" aria-hidden="true" /> Sunucuyu sil
                </button>
              </div>
            </section>
          )}

          {tab === 'channels' && (
            <section className="settings-section">
              <h3>Kategoriler ve kanallar</h3>
              <p className="settings-lead">
                Kanal adını veya konusunu değiştirdikten sonra onay butonuna bas veya Enter'a tıkla.
              </p>

              <h4 className="settings-subhead">Kategoriler</h4>
              <div className="settings-channel-list">
                {categories.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    busy={busy}
                    onSave={(catName) =>
                      void run(() => updateCategory(category.id, catName), 'Kategori güncellendi.')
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
                      void run(() => updateChannel(channel.id, patch), 'Kanal ve konusu kaydedildi.')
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
              <h3>Üyeler ({members.length})</h3>
              <p className="settings-lead">
                Üyelerin yetkisini yönetebilir, özel rol verebilir veya tek tıkla geri alabilirsin.
              </p>

              <div className="settings-member-list">
                {members.map((member) => {
                  const assignedIds = new Set(
                    memberRoles
                      .filter((row) => row.user_id === member.user_id)
                      .map((row) => row.role_id),
                  )
                  const assignedRoles = roles.filter((role) => assignedIds.has(role.id))
                  const availableRoles = roles.filter((role) => !assignedIds.has(role.id))

                  return (
                    <div key={member.user_id} className="settings-member-card">
                      <div className="settings-member-row">
                        <Avatar
                          src={member.avatar_url}
                          name={member.display_name}
                          status={member.status}
                          showStatus
                          size={34}
                        />
                        <div className="settings-member-row__names">
                          <strong>{member.display_name}</strong>
                          <small>@{member.username}</small>
                        </div>

                        {member.role === 'owner' ? (
                          <span className="role-badge role-badge--owner">Sahip</span>
                        ) : (
                          <>
                            <select
                              className="settings-select"
                              value={member.role}
                              disabled={busy}
                              aria-label={`${member.display_name} yetkisi`}
                              onChange={(e) => {
                                if (!server) return
                                const nextRole = e.target.value as ServerMemberView['role']
                                void run(async () => {
                                  await updateMemberRole(server.id, member.user_id, nextRole)
                                  await refreshRolesAndMembers(server.id)
                                }, 'Üye yetkisi güncellendi.')
                              }}
                            >
                              <option value="admin">Yönetici</option>
                              <option value="member">Üye</option>
                            </select>
                            <button
                              className="icon-button icon-button--danger"
                              type="button"
                              title="Sunucudan çıkar"
                              aria-label={`${member.display_name} sunucudan çıkar`}
                              disabled={busy}
                              onClick={() => {
                                if (!server) return
                                void run(async () => {
                                  await removeMember(server.id, member.user_id)
                                  await refreshRolesAndMembers(server.id)
                                }, 'Üye sunucudan çıkarıldı.')
                              }}
                            >
                              <i className="fa-solid fa-user-minus" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>

                      <div className="member-roles-strip">
                        {assignedRoles.map((role) => (
                          <span
                            key={role.id}
                            className="custom-role-chip"
                            style={{ borderColor: role.color, color: role.color }}
                          >
                            <span
                              className="custom-role-chip__dot"
                              style={{ background: role.color }}
                            />
                            <span>{role.name}</span>
                            <button
                              type="button"
                              className="custom-role-chip__remove"
                              title={`${role.name} rolünü geri al`}
                              aria-label={`${role.name} rolünü geri al`}
                              disabled={busy}
                              onClick={() => {
                                if (!server) return
                                void run(async () => {
                                  await revokeRoleFromMember(server.id, member.user_id, role.id)
                                  await refreshRolesAndMembers(server.id)
                                }, `${role.name} rolü geri alındı.`)
                              }}
                            >
                              <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                          </span>
                        ))}

                        {availableRoles.length > 0 && (
                          <select
                            className="settings-select settings-select--compact"
                            value=""
                            disabled={busy}
                            aria-label={`${member.display_name} kullanıcısına rol ver`}
                            onChange={(e) => {
                              const roleId = e.target.value
                              if (!server || !roleId) return
                              const picked = roles.find((r) => r.id === roleId)
                              void run(async () => {
                                await assignRoleToMember(server.id, member.user_id, roleId)
                                await refreshRolesAndMembers(server.id)
                              }, `${picked?.name ?? 'Rol'} verildi.`)
                            }}
                          >
                            <option value="">+ Rol ver</option>
                            {availableRoles.map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {tab === 'roles' && (
            <section className="settings-section">
              <h3>Sunucu rolleri ({roles.length})</h3>
              <p className="settings-lead">
                Discord tarzı özel renkli roller oluştur, yetkilerini belirle ve Üyeler sekmesinden
                üyelere ver veya geri al.
              </p>

              <div className="role-creator">
                <div className="role-creator__top">
                  <label className="field">
                    <span className="field__label">Rol adı</span>
                    <span className="field__control">
                      <i className="fa-solid fa-tag" aria-hidden="true" />
                      <input
                        value={newRoleName}
                        onChange={(e) => setNewRoleName(e.target.value)}
                        placeholder="Örneğin: Moderatör, VIP, Tasarımcı"
                        maxLength={32}
                      />
                    </span>
                  </label>
                  <label className="field role-creator__color-field">
                    <span className="field__label">Renk</span>
                    <input
                      type="color"
                      className="role-color-input"
                      value={newRoleColor}
                      onChange={(e) => setNewRoleColor(e.target.value)}
                      aria-label="Özel rol rengi"
                    />
                  </label>
                </div>

                <div className="role-color-swatches">
                  {ROLE_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      className={`role-color-swatch ${newRoleColor.toLowerCase() === swatch.toLowerCase() ? 'is-active' : ''}`}
                      style={{ background: swatch }}
                      aria-label={`Renk ${swatch}`}
                      onClick={() => setNewRoleColor(swatch)}
                    />
                  ))}
                </div>

                <div className="role-perm-grid">
                  {PERMISSION_LABELS.map((perm) => (
                    <label key={perm.key} className="role-perm-item">
                      <input
                        type="checkbox"
                        checked={newRolePerms.includes(perm.key)}
                        onChange={() => toggleNewRolePerm(perm.key)}
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  className="btn btn--primary"
                  type="button"
                  disabled={busy || !server || !newRoleName.trim()}
                  onClick={() => {
                    if (!server) return
                    void run(async () => {
                      await createServerRole(server.id, {
                        name: newRoleName,
                        color: newRoleColor,
                        permissions: newRolePerms,
                      })
                      setNewRoleName('')
                      setNewRolePerms([])
                      await refreshRolesAndMembers(server.id)
                    }, 'Yeni rol oluşturuldu.')
                  }}
                >
                  <i className="fa-solid fa-plus" aria-hidden="true" /> Rol oluştur
                </button>
              </div>

              <div className="role-list">
                {roles.map((role) => (
                  <RoleRow
                    key={role.id}
                    role={role}
                    busy={busy}
                    onSave={(patch) => {
                      if (!server) return
                      void run(async () => {
                        await updateServerRole(role.id, patch)
                        await refreshRolesAndMembers(server.id)
                      }, 'Rol güncellendi.')
                    }}
                    onDelete={() => {
                      if (!server) return
                      void run(async () => {
                        await deleteServerRole(role.id)
                        await refreshRolesAndMembers(server.id)
                      }, 'Rol silindi.')
                    }}
                  />
                ))}
                {roles.length === 0 && (
                  <p className="settings-footnote">Henüz özel rol oluşturulmadı.</p>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </Overlay>
  )
}

interface CategoryRowProps {
  category: ChannelCategory
  busy: boolean
  onSave: (name: string) => void
  onDelete: () => void
}

function CategoryRow({ category, busy, onSave, onDelete }: CategoryRowProps) {
  const [name, setName] = useState(category.name)

  useEffect(() => {
    setName(category.name)
  }, [category.name])

  return (
    <div className="settings-channel-row">
      <span className="settings-channel-row__kind">
        <i className="fa-solid fa-folder" aria-hidden="true" />
      </span>
      <input
        className="settings-inline-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && name.trim().length >= 2) onSave(name.trim())
        }}
        aria-label="Kategori adı"
        maxLength={40}
      />
      <button
        className="icon-button"
        type="button"
        title="Kaydet"
        aria-label="Kategoriyi kaydet"
        disabled={busy || name.trim().length < 2}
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

interface ChannelRowProps {
  channel: Channel
  busy: boolean
  onSave: (patch: Partial<Pick<Channel, 'name' | 'topic'>>) => void
  onDelete: () => void
}

function ChannelRow({ channel, busy, onSave, onDelete }: ChannelRowProps) {
  const [name, setName] = useState(channel.name)
  const [topic, setTopic] = useState(channel.topic ?? '')

  useEffect(() => {
    setName(channel.name)
    setTopic(channel.topic ?? '')
  }, [channel.name, channel.topic])

  function submit() {
    if (name.trim().length < 2) return
    onSave({ name: name.trim(), topic: topic.trim() || null })
  }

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
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
        }}
        aria-label="Kanal adı"
        maxLength={40}
      />
      <input
        className="settings-inline-input settings-inline-input--topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
        }}
        placeholder="Kanal konusu..."
        aria-label="Kanal konusu"
        maxLength={120}
      />
      <button
        className="icon-button"
        type="button"
        title="Kanalı kaydet"
        aria-label="Kanalı kaydet"
        disabled={busy || name.trim().length < 2}
        onClick={submit}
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

interface RoleRowProps {
  role: CustomRole
  busy: boolean
  onSave: (patch: { name: string; color: string; permissions: RolePermission[] }) => void
  onDelete: () => void
}

function RoleRow({ role, busy, onSave, onDelete }: RoleRowProps) {
  const [name, setName] = useState(role.name)
  const [color, setColor] = useState(role.color)
  const [perms, setPerms] = useState<RolePermission[]>(role.permissions)

  useEffect(() => {
    setName(role.name)
    setColor(role.color)
    setPerms(role.permissions)
  }, [role.name, role.color, role.permissions])

  function togglePerm(perm: RolePermission) {
    setPerms((current) =>
      current.includes(perm) ? current.filter((item) => item !== perm) : [...current, perm],
    )
  }

  return (
    <div className="role-card">
      <div className="role-card__top">
        <input
          type="color"
          className="role-color-input"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          aria-label={`${role.name} rengi`}
        />
        <input
          className="settings-inline-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={32}
          aria-label="Rol adı"
        />
        <button
          className="icon-button"
          type="button"
          title="Rolü kaydet"
          aria-label="Rolü kaydet"
          disabled={busy || !name.trim()}
          onClick={() => onSave({ name: name.trim(), color, permissions: perms })}
        >
          <i className="fa-solid fa-check" aria-hidden="true" />
        </button>
        <button
          className="icon-button icon-button--danger"
          type="button"
          title="Rolü sil"
          aria-label="Rolü sil"
          disabled={busy}
          onClick={onDelete}
        >
          <i className="fa-solid fa-trash" aria-hidden="true" />
        </button>
      </div>
      <div className="role-perm-grid">
        {PERMISSION_LABELS.map((perm) => (
          <label key={perm.key} className="role-perm-item">
            <input
              type="checkbox"
              checked={perms.includes(perm.key)}
              onChange={() => togglePerm(perm.key)}
            />
            <span>{perm.label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
