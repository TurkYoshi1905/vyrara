import { useEffect, useState } from 'react'
import { AuditLogPanel } from '@/components/app/AuditLogPanel'
import { DiscoverServerCard } from '@/components/app/DiscoverServerCard'
import { ServerEmojisPanel } from '@/components/app/ServerEmojisPanel'
import { Avatar } from '@/components/ui/Avatar'
import { AvatarUpload } from '@/components/ui/AvatarUpload'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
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
  recordAuditLog,
  removeMember,
  reorderChannels,
  reorderServerRoles,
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

type Tab = 'general' | 'channels' | 'members' | 'roles' | 'discover' | 'emojis' | 'audit'
type RoleSubTab = 'display' | 'permissions' | 'members'

const TABS: Array<{ key: Tab; labelKey: TranslationKey; icon: string }> = [
  { key: 'general', labelKey: 'serverCfg.tabGeneral', icon: 'fa-sliders' },
  { key: 'channels', labelKey: 'serverCfg.tabChannels', icon: 'fa-hashtag' },
  { key: 'members', labelKey: 'shell.members', icon: 'fa-users' },
  { key: 'roles', labelKey: 'serverCfg.tabRoles', icon: 'fa-shield-halved' },
  { key: 'discover', labelKey: 'serverCfg.tabDiscover', icon: 'fa-compass' },
  { key: 'emojis', labelKey: 'serverCfg.tabExpressions', icon: 'fa-face-smile' },
  { key: 'audit', labelKey: 'serverCfg.tabAudit', icon: 'fa-clipboard-list' },
]

const ROLE_COLORS = [
  '#5865F2',
  '#3B82F6',
  '#06B6D4',
  '#22C55E',
  '#84CC16',
  '#EAB308',
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#A855F7',
  '#14B8A6',
  '#94A3B8',
]

const PERMISSION_GROUPS: Array<{
  titleKey: TranslationKey
  items: Array<{ key: RolePermission; labelKey: TranslationKey; descKey: TranslationKey; danger?: boolean }>
}> = [
  {
    titleKey: 'serverCfg.permGroupGeneral',
    items: [
      {
        key: 'administrator',
        labelKey: 'serverCfg.permAdministrator',
        descKey: 'serverCfg.permAdministratorDesc',
        danger: true,
      },
      { key: 'manage_server', labelKey: 'serverCfg.permManageServer', descKey: 'serverCfg.permManageServerDesc' },
      { key: 'manage_channels', labelKey: 'serverCfg.permManageChannels', descKey: 'serverCfg.permManageChannelsDesc' },
      { key: 'manage_roles', labelKey: 'serverCfg.permManageRoles', descKey: 'serverCfg.permManageRolesDesc' },
      {
        key: 'manage_expressions',
        labelKey: 'serverCfg.permManageExpressions',
        descKey: 'serverCfg.permManageExpressionsDesc',
      },
      {
        key: 'view_audit_log',
        labelKey: 'serverCfg.permViewAudit',
        descKey: 'serverCfg.permViewAuditDesc',
      },
      { key: 'create_invites', labelKey: 'serverCfg.permCreateInvites', descKey: 'serverCfg.permCreateInvitesDesc' },
    ],
  },
  {
    titleKey: 'serverCfg.permGroupMember',
    items: [
      { key: 'kick_members', labelKey: 'serverCfg.permKickMembers', descKey: 'serverCfg.permKickMembersDesc' },
    ],
  },
  {
    titleKey: 'serverCfg.permGroupText',
    items: [
      { key: 'send_messages', labelKey: 'serverCfg.permSendMessages', descKey: 'serverCfg.permSendMessagesDesc' },
      { key: 'manage_messages', labelKey: 'serverCfg.permManageMessages', descKey: 'serverCfg.permManageMessagesDesc' },
      { key: 'mention_everyone', labelKey: 'serverCfg.permMentionEveryone', descKey: 'serverCfg.permMentionEveryoneDesc' },
      { key: 'attach_links', labelKey: 'serverCfg.permAttachLinks', descKey: 'serverCfg.permAttachLinksDesc' },
    ],
  },
]

interface ServerSettingsModalProps {
  open: boolean
  onClose: () => void
  server: Server | null
  channels: Channel[]
  categories: ChannelCategory[]
  canManage: boolean
  /** manage_expressions helper aynası: owner/admin/administrator bu yetkiye otomatik sahiptir. */
  canManageExpressions: boolean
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
  canManageExpressions,
  onChanged,
  onDeleteServer,
}: ServerSettingsModalProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('general')
  const [name, setName] = useState(server?.name ?? '')
  const [description, setDescription] = useState(server?.description ?? '')
  const [iconUrl, setIconUrl] = useState(server?.icon_url ?? '')
  const [discoverOn, setDiscoverOn] = useState(server?.discover_enabled ?? false)
  const [members, setMembers] = useState<ServerMemberView[]>([])
  const [memberQuery, setMemberQuery] = useState('')
  const [roles, setRoles] = useState<CustomRole[]>([])
  const [memberRoles, setMemberRoles] = useState<ServerMemberRole[]>([])
  const [newName, setNewName] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newKind, setNewKind] = useState<'text' | 'voice'>('text')
  const [dragChannelId, setDragChannelId] = useState<string | null>(null)
  const [dragOverChannelId, setDragOverChannelId] = useState<string | null>(null)

  // 2-pane Role Studio state
  const [selectedRoleId, setSelectedRoleId] = useState<string | 'new'>('new')
  const [mobileRoleDetail, setMobileRoleDetail] = useState(false)
  const [roleSubTab, setRoleSubTab] = useState<RoleSubTab>('display')
  const [roleSearch, setRoleSearch] = useState('')
  const [permSearch, setPermSearch] = useState('')
  const [dragRoleId, setDragRoleId] = useState<string | null>(null)
  const [dragOverRoleId, setDragOverRoleId] = useState<string | null>(null)
  const [roleName, setRoleName] = useState('')
  const [roleColor, setRoleColor] = useState(ROLE_COLORS[0])
  const [rolePerms, setRolePerms] = useState<RolePermission[]>(['send_messages', 'attach_links'])

  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const serverId = server?.id ?? null

  const expressionOnly = !canManage && canManageExpressions
  const [mobileDetail, setMobileDetail] = useState(false)

  useEffect(() => {
    if (!open || !serverId) return
    setTab(expressionOnly ? 'emojis' : 'general')
    setMobileDetail(false)
    setMobileRoleDetail(false)
    setNotice(null)
  }, [open, serverId, expressionOnly])

  // Yetki modal açıkken geri alınırsa modalı güvenli şekilde kapat.
  useEffect(() => {
    if (open && !canManage && !canManageExpressions) onClose()
  }, [open, canManage, canManageExpressions, onClose])

  useEffect(() => {
    if (!open || !server) return
    setName(server.name)
    setDescription(server.description ?? '')
    setIconUrl(server.icon_url ?? '')
    setDiscoverOn(server.discover_enabled ?? false)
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
        if (nextRoles.length > 0) {
          selectRole(nextRoles[0], false)
        } else {
          startNewRole(false)
        }
      })
      .catch((cause) => {
        if (active) {
          setNotice({ kind: 'error', text: errorMessage(cause, t('serverCfg.loadFailed')) })
        }
      })
    return () => {
      active = false
    }
  }, [open, serverId])

  function selectRole(role: CustomRole, openMobileDetail = true) {
    setSelectedRoleId(role.id)
    setRoleName(role.name)
    setRoleColor(role.color)
    setRolePerms(role.permissions)
    setMobileRoleDetail(openMobileDetail)
  }

  function startNewRole(openMobileDetail = true) {
    setSelectedRoleId('new')
    setRoleSubTab('display')
    setRoleName('')
    setRoleColor(ROLE_COLORS[0])
    setRolePerms(['send_messages', 'attach_links'])
    setMobileRoleDetail(openMobileDetail)
  }

  async function persistRoleOrder(nextRoles: CustomRole[]) {
    if (!server) return
    setRoles(nextRoles)
    await run(async () => {
      await reorderServerRoles(nextRoles.map((r) => r.id))
      await recordAuditLog({
        serverId: server.id,
        actorId: user?.id,
        action: 'role.reorder',
        category: 'role',
        targetLabel: `${nextRoles.length} rol`,
        details: { order: nextRoles.map((r) => r.name) },
      })
      await refreshRolesAndMembers(server.id)
    }, t('serverCfg.roleOrderSaved'))
  }

  function handleDropRole(targetId: string) {
    if (!dragRoleId || dragRoleId === targetId) {
      setDragRoleId(null)
      setDragOverRoleId(null)
      return
    }
    const ordered = [...roles]
    const fromIndex = ordered.findIndex((r) => r.id === dragRoleId)
    const toIndex = ordered.findIndex((r) => r.id === targetId)
    if (fromIndex < 0 || toIndex < 0) return
    const [moved] = ordered.splice(fromIndex, 1)
    ordered.splice(toIndex, 0, moved)
    setDragRoleId(null)
    setDragOverRoleId(null)
    void persistRoleOrder(ordered)
  }

  function moveRole(roleId: string, delta: -1 | 1) {
    const ordered = [...roles]
    const index = ordered.findIndex((r) => r.id === roleId)
    const target = index + delta
    if (index < 0 || target < 0 || target >= ordered.length) return
    const [moved] = ordered.splice(index, 1)
    ordered.splice(target, 0, moved)
    void persistRoleOrder(ordered)
  }

  async function refreshRolesAndMembers(id: string) {
    const [nextMembers, nextRoles, nextMemberRoles] = await Promise.all([
      loadServerMembers(id),
      loadServerRoles(id),
      loadServerMemberRoles(id),
    ])
    setMembers(nextMembers)
    setRoles(nextRoles)
    setMemberRoles(nextMemberRoles)
    return nextRoles
  }

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true)
    setNotice(null)
    try {
      await action()
      onChanged()
      setNotice({ kind: 'ok', text: success })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('friends.actionFailed')) })
    } finally {
      setBusy(false)
    }
  }

  function toggleRolePerm(perm: RolePermission) {
    setRolePerms((current) =>
      current.includes(perm) ? current.filter((item) => item !== perm) : [...current, perm],
    )
  }

  function handleDropChannel(targetId: string) {
    if (!dragChannelId || dragChannelId === targetId) {
      setDragChannelId(null)
      setDragOverChannelId(null)
      return
    }
    const ordered = [...channels].sort((a, b) => a.position - b.position)
    const fromIndex = ordered.findIndex((c) => c.id === dragChannelId)
    const toIndex = ordered.findIndex((c) => c.id === targetId)
    if (fromIndex < 0 || toIndex < 0) return

    const [moved] = ordered.splice(fromIndex, 1)
    ordered.splice(toIndex, 0, moved)

    const updates = ordered.map((c, idx) => ({
      id: c.id,
      position: idx,
      category_id: c.category_id ?? null,
    }))
    setDragChannelId(null)
    setDragOverChannelId(null)
    void run(async () => {
      await reorderChannels(updates)
      if (server) {
        await recordAuditLog({
          serverId: server.id,
          actorId: user?.id,
          action: 'channel.reorder',
          category: 'channel',
          targetLabel: `${ordered.length} kanal`,
          details: { order: ordered.map((c) => `#${c.name}`) },
        })
      }
    }, t('serverCfg.channelOrderSaved'))
  }

  function moveChannel(channelId: string, delta: -1 | 1) {
    const ordered = [...channels].sort((a, b) => a.position - b.position)
    const index = ordered.findIndex((c) => c.id === channelId)
    const target = index + delta
    if (index < 0 || target < 0 || target >= ordered.length) return
    const [moved] = ordered.splice(index, 1)
    ordered.splice(target, 0, moved)
    const updates = ordered.map((c, idx) => ({
      id: c.id,
      position: idx,
      category_id: c.category_id ?? null,
    }))
    void run(async () => {
      await reorderChannels(updates)
      if (server) {
        await recordAuditLog({
          serverId: server.id,
          actorId: user?.id,
          action: 'channel.reorder',
          category: 'channel',
          targetLabel: `${ordered.length} kanal`,
          details: { order: ordered.map((c) => `#${c.name}`) },
        })
      }
    }, t('serverCfg.channelOrderSaved'))
  }

  if (!canManage && !canManageExpressions) {
    return (
      <Overlay
        open={open}
        onClose={onClose}
        labelledBy="server-settings-title"
        className="settings-modal"
      >
        <header className="modal-head">
          <div>
            <span className="auth-eyebrow">{t('serverCfg.eyebrow')}</span>
            <h2 id="server-settings-title">{t('serverCfg.lockedTitle')}</h2>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <div className="modal-body">
          <p className="modal-lead">{t('serverCfg.noAccess')}</p>
        </div>
      </Overlay>
    )
  }

  const currentMember = members.find((m) => m.user_id === user?.id)
  const myRoleIds = new Set(
    memberRoles.filter((mr) => mr.user_id === user?.id).map((mr) => mr.role_id),
  )
  const canViewAuditLog =
    !currentMember ||
    currentMember.role === 'owner' ||
    currentMember.role === 'admin' ||
    roles.some(
      (r) =>
        myRoleIds.has(r.id) &&
        (r.permissions.includes('administrator') || r.permissions.includes('view_audit_log')),
    )

  const visibleTabs = TABS.filter((item) =>
    expressionOnly ? item.key === 'emojis' : item.key !== 'audit' || canViewAuditLog,
  )
  const orderedChannels = [...channels].sort((a, b) => a.position - b.position)

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="server-settings-title"
      className={`settings-modal server-settings-modal ${expressionOnly || mobileDetail ? 'is-mobile-detail' : 'is-mobile-list'}`}
    >
      <header className="modal-head">
        {!expressionOnly && (
          <button
            type="button"
            className="modal-close settings-mobile-back"
            aria-label={t('settingsModal.backToCategories')}
            onClick={() => setMobileDetail(false)}
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </button>
        )}
        <div>
          <span className="auth-eyebrow">{t('serverCfg.eyebrow')}</span>
          <h2 id="server-settings-title">{server?.name ?? t('serverCfg.serverFallback')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="settings-layout">
        <nav className="settings-tabs" aria-label={t('serverCfg.sectionsAria')}>
          {visibleTabs.map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setMobileDetail(true)
                setNotice(null)
              }}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{t(item.labelKey)}</span>
              <i className="fa-solid fa-chevron-right settings-tabs__chevron" aria-hidden="true" />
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
              <h3>{t('serverCfg.identityTitle')}</h3>
              <p className="settings-lead">{t('serverCfg.identityLead')}</p>

              <AvatarUpload
                userId={user?.id ?? null}
                value={iconUrl}
                prefix="avatar"
                label={t('serverCfg.serverIconUpload')}
                onUploaded={(url) => {
                  setIconUrl(url)
                  if (!server) return
                  void run(async () => {
                    await updateServer(server.id, {
                      name: name.trim() || server.name,
                      description: description.trim() || null,
                      icon_url: url,
                    })
                    await recordAuditLog({
                      serverId: server.id,
                      actorId: user?.id,
                      action: 'server.icon_update',
                      category: 'server',
                      targetLabel: server.name,
                    })
                  }, t('serverCfg.iconUpdated'))
                }}
              />

              <label className="field">
                <span className="field__label">{t('deleteServer.serverName')}</span>
                <span className="field__control">
                  <i className="fa-solid fa-server" aria-hidden="true" />
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                </span>
              </label>

              <label className="field">
                <span className="field__label">{t('serverCfg.description')}</span>
                <textarea
                  className="profile-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={200}
                  rows={2}
                  placeholder={t('serverCfg.descriptionPlaceholder')}
                />
              </label>

              <label className="field">
                <span className="field__label">{t('serverCfg.iconUrl')}</span>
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
                  void run(async () => {
                    const nextName = name.trim()
                    await updateServer(server!.id, {
                      name: nextName,
                      description: description.trim() || null,
                      icon_url: iconUrl.trim() || null,
                    })
                    await recordAuditLog({
                      serverId: server!.id,
                      actorId: user?.id,
                      action: 'server.update',
                      category: 'server',
                      targetLabel: nextName,
                      details: {
                        previousName: server!.name !== nextName ? server!.name : undefined,
                        name: nextName,
                      },
                    })
                  }, t('serverCfg.serverUpdated'))
                }
              >
                <i className="fa-solid fa-check" aria-hidden="true" /> {t('crop.save')}
              </button>

              <div className="settings-danger-zone">
                <h4>{t('serverCfg.dangerZone')}</h4>
                <p className="settings-footnote">{t('serverCfg.dangerLead')}</p>
                <button
                  className="btn btn--danger"
                  type="button"
                  disabled={busy || !server}
                  onClick={onDeleteServer}
                >
                  <i className="fa-solid fa-trash" aria-hidden="true" /> {t('serverCfg.deleteServerBtn')}
                </button>
              </div>
            </section>
          )}

          {tab === 'channels' && (
            <section className="settings-section">
              <h3>{t('serverCfg.channelsTitle')}</h3>
              <p className="settings-lead">{t('serverCfg.channelsLead')}</p>

              <h4 className="settings-subhead">{t('serverCfg.categoriesHead')}</h4>
              <div className="settings-channel-list">
                {categories.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    busy={busy}
                    onSave={(catName) =>
                      void run(async () => {
                        await updateCategory(category.id, catName)
                        if (server) {
                          await recordAuditLog({
                            serverId: server.id,
                            actorId: user?.id,
                            action: 'category.update',
                            category: 'channel',
                            targetLabel: catName,
                            details: { previousName: category.name, name: catName },
                          })
                        }
                      }, t('serverCfg.categoryUpdated'))
                    }
                    onDelete={() =>
                      void run(async () => {
                        await deleteCategory(category.id)
                        if (server) {
                          await recordAuditLog({
                            serverId: server.id,
                            actorId: user?.id,
                            action: 'category.delete',
                            category: 'channel',
                            targetLabel: category.name,
                          })
                        }
                      }, t('serverCfg.categoryDeleted'))
                    }
                  />
                ))}
                {categories.length === 0 && (
                  <p className="settings-footnote">{t('serverCfg.noCategories')}</p>
                )}
              </div>

              <div className="settings-new-channel">
                <span className="field__label">{t('serverCfg.newCategory')}</span>
                <div className="settings-new-channel__row">
                  <span className="field__control">
                    <i className="fa-solid fa-folder" aria-hidden="true" />
                    <input
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder={t('createChannel.namePlaceholder')}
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
                        const label = newCategoryName.trim()
                        await createCategory(server.id, label)
                        await recordAuditLog({
                          serverId: server.id,
                          actorId: user?.id,
                          action: 'category.create',
                          category: 'channel',
                          targetLabel: label,
                        })
                        setNewCategoryName('')
                      }, t('serverCfg.categoryCreated'))
                    }
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" /> {t('serverCfg.add')}
                  </button>
                </div>
              </div>

              <h4 className="settings-subhead">{t('serverCfg.channelsSortHead')}</h4>
              <div className="settings-channel-list">
                {orderedChannels.map((channel, index) => (
                  <ChannelRow
                    key={channel.id}
                    channel={channel}
                    categories={categories}
                    busy={busy}
                    isFirst={index === 0}
                    isLast={index === orderedChannels.length - 1}
                    dragging={dragChannelId === channel.id}
                    dragOver={dragOverChannelId === channel.id}
                    onDragStart={() => setDragChannelId(channel.id)}
                    onDragOver={() => {
                      if (dragChannelId && dragChannelId !== channel.id) {
                        setDragOverChannelId(channel.id)
                      }
                    }}
                    onDrop={() => handleDropChannel(channel.id)}
                    onDragEnd={() => {
                      setDragChannelId(null)
                      setDragOverChannelId(null)
                    }}
                    onMove={(delta) => moveChannel(channel.id, delta)}
                    onSave={(patch) =>
                      void run(async () => {
                        await updateChannel(channel.id, patch)
                        if (server) {
                          await recordAuditLog({
                            serverId: server.id,
                            actorId: user?.id,
                            action: 'channel.update',
                            category: 'channel',
                            targetLabel: `#${patch.name ?? channel.name}`,
                            details: {
                              previousName:
                                patch.name && patch.name !== channel.name ? channel.name : undefined,
                              name: patch.name ?? channel.name,
                            },
                          })
                        }
                      }, t('serverCfg.channelSaved'))
                    }
                    onDelete={() =>
                      void run(async () => {
                        await deleteChannel(channel.id)
                        if (server) {
                          await recordAuditLog({
                            serverId: server.id,
                            actorId: user?.id,
                            action: 'channel.delete',
                            category: 'channel',
                            targetLabel: `#${channel.name}`,
                          })
                        }
                      }, t('serverCfg.channelDeleted'))
                    }
                  />
                ))}
                {orderedChannels.length === 0 && (
                  <p className="settings-footnote">{t('sidebar.noChannels')}</p>
                )}
              </div>

              <div className="settings-new-channel">
                <span className="field__label">{t('serverCfg.newChannel')}</span>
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
                    aria-label={t('serverCfg.channelTypeAria')}
                  >
                    <option value="text">{t('createChannel.textType')}</option>
                    <option value="voice">{t('createChannel.voiceType')}</option>
                  </select>
                  <button
                    className="btn btn--ghost"
                    type="button"
                    disabled={busy || !server || newName.trim().length < 2}
                    onClick={() =>
                      void run(async () => {
                        if (!server) return
                        const cleanName = newName.trim()
                        await createChannel(server.id, {
                          name: cleanName,
                          kind: newKind,
                          topic: null,
                        })
                        await recordAuditLog({
                          serverId: server.id,
                          actorId: user?.id,
                          action: 'channel.create',
                          category: 'channel',
                          targetLabel: `#${cleanName}`,
                          details: {
                            kind: newKind === 'voice' ? t('createChannel.voiceType') : t('createChannel.textType'),
                          },
                        })
                        setNewName('')
                      }, t('serverCfg.channelOpened'))
                    }
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" /> {t('serverCfg.add')}
                  </button>
                </div>
              </div>
            </section>
          )}

          {tab === 'members' && (() => {
            const q = memberQuery.trim().toLocaleLowerCase('tr')
            const filteredMembers = q
              ? members.filter((member) => {
                  const assignedIds = new Set(
                    memberRoles
                      .filter((row) => row.user_id === member.user_id)
                      .map((row) => row.role_id),
                  )
                  const assignedNames = roles
                    .filter((role) => assignedIds.has(role.id))
                    .map((role) => role.name.toLocaleLowerCase('tr'))
                  return (
                    member.display_name.toLocaleLowerCase('tr').includes(q) ||
                    member.username.toLocaleLowerCase('tr').includes(q) ||
                    member.role.toLocaleLowerCase('tr').includes(q) ||
                    assignedNames.some((roleName) => roleName.includes(q))
                  )
                })
              : members

            return (
              <section className="settings-section">
                <h3>
                  {t('shell.members')} ({filteredMembers.length}
                  {q ? ` / ${members.length}` : ''})
                </h3>
                <p className="settings-lead">{t('serverCfg.membersLead')}</p>

                <label className="settings-member-search">
                  <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(event) => setMemberQuery(event.target.value)}
                    placeholder={t('serverCfg.memberSearchPlaceholder')}
                    aria-label={t('serverCfg.memberSearchAria')}
                  />
                  {memberQuery && (
                    <button
                      type="button"
                      className="member-search__clear"
                      aria-label={t('common.clearSearch')}
                      onClick={() => setMemberQuery('')}
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                  )}
                </label>

                <div className="settings-member-list">
                  {filteredMembers.map((member) => {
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
                          <span className="role-badge role-badge--owner">{t('serverCfg.ownerBadge')}</span>
                        ) : (
                          <>
                            <select
                              className="settings-select"
                              value={member.role}
                              disabled={busy}
                              aria-label={t('serverCfg.memberPermissionAria').replace('{name}', member.display_name)}
                              onChange={(e) => {
                                if (!server) return
                                const nextRole = e.target.value as ServerMemberView['role']
                                void run(async () => {
                                  await updateMemberRole(server.id, member.user_id, nextRole)
                                  await recordAuditLog({
                                    serverId: server.id,
                                    actorId: user?.id,
                                    action: 'member.role_update',
                                    category: 'member',
                                    targetLabel: member.display_name,
                                    details: {
                                      role:
                                        nextRole === 'admin'
                                          ? t('serverCfg.adminRole')
                                          : t('serverCfg.memberRole'),
                                    },
                                  })
                                  await refreshRolesAndMembers(server.id)
                                }, t('serverCfg.memberRoleUpdated'))
                              }}
                            >
                              <option value="admin">{t('serverCfg.adminRole')}</option>
                              <option value="member">{t('serverCfg.memberRole')}</option>
                            </select>
                            <button
                              className="icon-button icon-button--danger"
                              type="button"
                              title={t('serverCfg.removeFromServer')}
                              aria-label={t('serverCfg.removeFromServerAria').replace(
                                '{name}',
                                member.display_name,
                              )}
                              disabled={busy}
                              onClick={() => {
                                if (!server) return
                                void run(async () => {
                                  await removeMember(server.id, member.user_id)
                                  await recordAuditLog({
                                    serverId: server.id,
                                    actorId: user?.id,
                                    action: 'member.kick',
                                    category: 'member',
                                    targetLabel: member.display_name,
                                  })
                                  await refreshRolesAndMembers(server.id)
                                }, t('serverCfg.memberRemoved'))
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
                              title={t('serverCfg.revokeRoleAria').replace('{role}', role.name)}
                              aria-label={t('serverCfg.revokeRoleAria').replace('{role}', role.name)}
                              disabled={busy}
                              onClick={() => {
                                if (!server) return
                                void run(async () => {
                                  await revokeRoleFromMember(server.id, member.user_id, role.id)
                                  await recordAuditLog({
                                    serverId: server.id,
                                    actorId: user?.id,
                                    action: 'role.revoke',
                                    category: 'role',
                                    targetLabel: `${role.name} ← ${member.display_name}`,
                                    details: { role: role.name, member: member.display_name },
                                  })
                                  await refreshRolesAndMembers(server.id)
                                }, t('serverCfg.roleRevokedSuccess').replace('{role}', role.name))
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
                            aria-label={t('serverCfg.giveRoleAria').replace('{name}', member.display_name)}
                            onChange={(e) => {
                              const roleId = e.target.value
                              if (!server || !roleId) return
                              const picked = roles.find((r) => r.id === roleId)
                              void run(async () => {
                                await assignRoleToMember(server.id, member.user_id, roleId)
                                await recordAuditLog({
                                  serverId: server.id,
                                  actorId: user?.id,
                                  action: 'role.assign',
                                  category: 'role',
                                  targetLabel: `${picked?.name ?? t('serverCfg.roleFallback')} → ${member.display_name}`,
                                  details: {
                                    role: picked?.name ?? t('serverCfg.roleFallback'),
                                    member: member.display_name,
                                  },
                                })
                                await refreshRolesAndMembers(server.id)
                              },
                                t('serverCfg.roleGivenSuccess').replace(
                                  '{role}',
                                  picked?.name ?? t('serverCfg.roleFallback'),
                                ),
                              )
                            }}
                          >
                            <option value="">{t('serverCfg.giveRolePlaceholder')}</option>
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
                  {filteredMembers.length === 0 && (
                    <p className="settings-footnote">{t('serverCfg.noMembersMatch')}</p>
                  )}
                </div>
              </section>
            )
          })()}

          {tab === 'roles' && (() => {
            const rq = roleSearch.trim().toLocaleLowerCase('tr')
            const visibleRoles = rq
              ? roles.filter((r) => r.name.toLocaleLowerCase('tr').includes(rq))
              : roles
            const pq = permSearch.trim().toLocaleLowerCase('tr')
            const filteredPermGroups = PERMISSION_GROUPS.map((group) => ({
              ...group,
              items: pq
                ? group.items.filter(
                    (perm) =>
                      t(perm.labelKey).toLocaleLowerCase('tr').includes(pq) ||
                      t(perm.descKey).toLocaleLowerCase('tr').includes(pq) ||
                      perm.key.includes(pq),
                  )
                : group.items,
            })).filter((group) => group.items.length > 0)

            const activeRoleMemberIds =
              selectedRoleId === 'new'
                ? new Set<string>()
                : new Set(
                    memberRoles
                      .filter((mr) => mr.role_id === selectedRoleId)
                      .map((mr) => mr.user_id),
                  )
            const activeRoleMembers = members.filter((m) => activeRoleMemberIds.has(m.user_id))
            const assignableMembers = members.filter((m) => !activeRoleMemberIds.has(m.user_id))

            return (
              <section className="settings-section">
                <div className="role-studio-head">
                  <div>
                    <h3>
                      {t('serverCfg.tabRoles')} ({roles.length})
                    </h3>
                    <p className="settings-lead">{t('serverCfg.rolesLead')}</p>
                  </div>
                  <button
                    className="btn btn--primary"
                    type="button"
                    onClick={() => startNewRole()}
                    disabled={busy}
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true" /> {t('serverCfg.newRole')}
                  </button>
                </div>

                <div className={`role-studio ${mobileRoleDetail ? 'is-mobile-detail' : ''}`}>
                  <aside className="role-studio__list" aria-label={t('serverCfg.rolesListAria')}>
                    <label className="role-studio__search">
                      <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                      <input
                        type="text"
                        value={roleSearch}
                        onChange={(e) => setRoleSearch(e.target.value)}
                        placeholder={t('serverCfg.searchRolesPlaceholder')}
                        aria-label={t('serverCfg.searchRolesAria')}
                      />
                    </label>

                    <button
                      type="button"
                      className={`role-studio__item role-studio__item--new ${selectedRoleId === 'new' ? 'is-active' : ''}`}
                      onClick={() => startNewRole()}
                    >
                      <i className="fa-solid fa-plus" aria-hidden="true" />
                      <span>{t('serverCfg.createRoleItem')}</span>
                    </button>

                    <div className="role-studio__items">
                      {visibleRoles.map((role) => {
                        const count = memberRoles.filter((mr) => mr.role_id === role.id).length
                        const realIndex = roles.findIndex((r) => r.id === role.id)
                        const isDragging = dragRoleId === role.id
                        const isDragOver = dragOverRoleId === role.id
                        return (
                          <div
                            key={role.id}
                            draggable={!rq && !busy}
                            onDragStart={() => setDragRoleId(role.id)}
                            onDragOver={(e) => {
                              e.preventDefault()
                              if (dragRoleId && dragRoleId !== role.id) {
                                setDragOverRoleId(role.id)
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault()
                              handleDropRole(role.id)
                            }}
                            onDragEnd={() => {
                              setDragRoleId(null)
                              setDragOverRoleId(null)
                            }}
                            className={`role-studio__row ${selectedRoleId === role.id ? 'is-active' : ''} ${isDragging ? 'is-dragging' : ''} ${isDragOver ? 'is-drag-over' : ''}`}
                          >
                            <span
                              className="role-studio__grip"
                              title={t('serverCfg.dragToReorder')}
                              aria-hidden="true"
                            >
                              <i className="fa-solid fa-grip-vertical" />
                            </span>
                            <button
                              type="button"
                              className="role-studio__select"
                              onClick={() => selectRole(role)}
                            >
                              <span
                                className="custom-role-chip__dot"
                                style={{ background: role.color }}
                              />
                              <span className="role-studio__item-name">{role.name}</span>
                              <span className="role-studio__item-count" title={t('serverCfg.membersCountTitle').replace('{n}', String(count))}>
                                {count}
                              </span>
                            </button>
                            {!rq && (
                              <div className="role-studio__order-btns">
                                <button
                                  type="button"
                                  title={t('serverCfg.moveUp')}
                                  aria-label={t('serverCfg.moveRoleUpAria').replace('{name}', role.name)}
                                  disabled={busy || realIndex <= 0}
                                  onClick={() => moveRole(role.id, -1)}
                                >
                                  <i className="fa-solid fa-chevron-up" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  title={t('serverCfg.moveDown')}
                                  aria-label={t('serverCfg.moveRoleDownAria').replace('{name}', role.name)}
                                  disabled={busy || realIndex >= roles.length - 1}
                                  onClick={() => moveRole(role.id, 1)}
                                >
                                  <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                      {visibleRoles.length === 0 && (
                        <p className="settings-footnote" style={{ padding: '8px 6px' }}>
                          {rq ? t('serverCfg.noRolesMatch') : t('serverCfg.noRolesYet')}
                        </p>
                      )}
                    </div>
                  </aside>

                  <div className="role-studio__editor">
                    <div className="role-studio__editor-head">
                      <button
                        type="button"
                        className="role-studio__back"
                        onClick={() => setMobileRoleDetail(false)}
                      >
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
                      </button>
                      <span
                        className="custom-role-chip"
                        style={{ borderColor: roleColor, color: roleColor }}
                      >
                        <span
                          className="custom-role-chip__dot"
                          style={{ background: roleColor }}
                        />
                        <span>{roleName.trim() || t('serverCfg.newRoleFallback')}</span>
                      </span>

                      <div className="role-subtabs" role="tablist" aria-label={t('serverCfg.roleTabsAria')}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={roleSubTab === 'display'}
                          className={`role-subtab ${roleSubTab === 'display' ? 'is-active' : ''}`}
                          onClick={() => setRoleSubTab('display')}
                        >
                          <i className="fa-solid fa-palette" aria-hidden="true" /> {t('serverCfg.appearanceTab')}
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={roleSubTab === 'permissions'}
                          className={`role-subtab ${roleSubTab === 'permissions' ? 'is-active' : ''}`}
                          onClick={() => setRoleSubTab('permissions')}
                        >
                          <i className="fa-solid fa-key" aria-hidden="true" /> {t('serverCfg.permissionsTab')}
                          <small>{rolePerms.length}</small>
                        </button>
                        {selectedRoleId !== 'new' && (
                          <button
                            type="button"
                            role="tab"
                            aria-selected={roleSubTab === 'members'}
                            className={`role-subtab ${roleSubTab === 'members' ? 'is-active' : ''}`}
                            onClick={() => setRoleSubTab('members')}
                          >
                            <i className="fa-solid fa-users" aria-hidden="true" /> {t('audit.catMember')}
                            <small>{activeRoleMembers.length}</small>
                          </button>
                        )}
                      </div>
                    </div>

                    {roleSubTab === 'display' && (
                      <div className="role-studio__pane">
                        <div className="role-creator__top">
                          <label className="field">
                            <span className="field__label">{t('serverCfg.roleName')}</span>
                            <span className="field__control">
                              <i className="fa-solid fa-tag" aria-hidden="true" />
                              <input
                                value={roleName}
                                onChange={(e) => setRoleName(e.target.value)}
                                placeholder={t('serverCfg.roleNamePlaceholder')}
                                maxLength={32}
                              />
                            </span>
                          </label>
                          <label className="field role-creator__color-field">
                            <span className="field__label">{t('serverCfg.customColor')}</span>
                            <input
                              type="color"
                              className="role-color-input"
                              value={roleColor}
                              onChange={(e) => setRoleColor(e.target.value)}
                              aria-label={t('serverCfg.customColorAria')}
                            />
                          </label>
                        </div>

                        <div className="field">
                          <span className="field__label">{t('serverCfg.presetColors')}</span>
                          <div className="role-color-swatches">
                            {ROLE_COLORS.map((swatch) => (
                              <button
                                key={swatch}
                                type="button"
                                className={`role-color-swatch ${roleColor.toLowerCase() === swatch.toLowerCase() ? 'is-active' : ''}`}
                                style={{ background: swatch }}
                                aria-label={t('serverCfg.colorAria').replace('{swatch}', swatch)}
                                onClick={() => setRoleColor(swatch)}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {roleSubTab === 'permissions' && (
                      <div className="role-studio__pane">
                        <div className="role-perm-toolbar">
                          <label className="role-studio__search">
                            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                            <input
                              type="text"
                              value={permSearch}
                              onChange={(e) => setPermSearch(e.target.value)}
                              placeholder={t('serverCfg.searchPermsPlaceholder')}
                              aria-label={t('serverCfg.searchPermsAria')}
                            />
                          </label>
                          <button
                            type="button"
                            className="btn btn--quiet"
                            onClick={() => setRolePerms([])}
                            disabled={rolePerms.length === 0}
                          >
                            {t('serverCfg.turnAllOff')}
                          </button>
                        </div>

                        <div className="role-perm-sections">
                          {filteredPermGroups.map((group) => (
                            <div key={group.titleKey} className="role-perm-group">
                              <h5>{t(group.titleKey)}</h5>
                              {group.items.map((perm) => {
                                const enabled = rolePerms.includes(perm.key)
                                return (
                                  <div
                                    key={perm.key}
                                    className={`role-perm-switch ${perm.danger ? 'is-danger' : ''}`}
                                  >
                                    <div>
                                      <strong>{t(perm.labelKey)}</strong>
                                      <small>{t(perm.descKey)}</small>
                                    </div>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={enabled}
                                      aria-label={t(perm.labelKey)}
                                      className={`settings-toggle ${enabled ? 'is-on' : ''}`}
                                      onClick={() => toggleRolePerm(perm.key)}
                                    >
                                      <span />
                                    </button>
                                  </div>
                                )
                              })}
                            </div>
                          ))}
                          {filteredPermGroups.length === 0 && (
                            <p className="settings-footnote">{t('serverCfg.noPermsMatch')}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {roleSubTab === 'members' && selectedRoleId !== 'new' && (
                      <div className="role-studio__pane">
                        {assignableMembers.length > 0 && (
                          <div className="role-member-add">
                            <select
                              className="settings-select"
                              value=""
                              disabled={busy}
                              aria-label={t('serverCfg.addMemberToRoleAria')}
                              onChange={(e) => {
                                const uid = e.target.value
                                if (!server || !uid) return
                                const targetMember = members.find((m) => m.user_id === uid)
                                void run(async () => {
                                  await assignRoleToMember(server.id, uid, selectedRoleId)
                                  await recordAuditLog({
                                    serverId: server.id,
                                    actorId: user?.id,
                                    action: 'role.assign',
                                    category: 'role',
                                    targetLabel: `${roleName} → ${
                                      targetMember?.display_name ?? t('common.member')
                                    }`,
                                    details: {
                                      role: roleName,
                                      member: targetMember?.display_name ?? t('common.member'),
                                    },
                                  })
                                  await refreshRolesAndMembers(server.id)
                                }, t('serverCfg.memberAddedToRole'))
                              }}
                            >
                              <option value="">{t('serverCfg.addMemberToRolePlaceholder')}</option>
                              {assignableMembers.map((m) => (
                                <option key={m.user_id} value={m.user_id}>
                                  {m.display_name} (@{m.username})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="role-member-list">
                          {activeRoleMembers.map((member) => (
                            <div key={member.user_id} className="role-member-item">
                              <Avatar
                                src={member.avatar_url}
                                name={member.display_name}
                                status={member.status}
                                showStatus
                                size={30}
                              />
                              <div className="settings-member-row__names">
                                <strong>{member.display_name}</strong>
                                <small>@{member.username}</small>
                              </div>
                              <button
                                type="button"
                                className="icon-button icon-button--danger"
                                title={t('serverCfg.removeFromRoleTitle')}
                                aria-label={t('serverCfg.removeFromRoleAria').replace(
                                  '{name}',
                                  member.display_name,
                                )}
                                disabled={busy}
                                onClick={() => {
                                  if (!server) return
                                  void run(async () => {
                                    await revokeRoleFromMember(
                                      server.id,
                                      member.user_id,
                                      selectedRoleId,
                                    )
                                    await recordAuditLog({
                                      serverId: server.id,
                                      actorId: user?.id,
                                      action: 'role.revoke',
                                      category: 'role',
                                      targetLabel: `${roleName} ← ${member.display_name}`,
                                      details: { role: roleName, member: member.display_name },
                                    })
                                    await refreshRolesAndMembers(server.id)
                                  }, t('serverCfg.memberRemovedFromRole'))
                                }}
                              >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                          {activeRoleMembers.length === 0 && (
                            <p className="settings-footnote">{t('serverCfg.noMembersInRole')}</p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="role-studio__actions">
                      {selectedRoleId !== 'new' && (
                        <button
                          className="btn btn--danger"
                          type="button"
                          disabled={busy || !server}
                          onClick={() => {
                            if (!server) return
                            const idToDelete = selectedRoleId
                            const deletedName = roleName
                            void run(async () => {
                              await deleteServerRole(idToDelete)
                              await recordAuditLog({
                                serverId: server.id,
                                actorId: user?.id,
                                action: 'role.delete',
                                category: 'role',
                                targetLabel: deletedName,
                              })
                              const next = await refreshRolesAndMembers(server.id)
                              if (next.length > 0) selectRole(next[0])
                              else startNewRole()
                            }, t('serverCfg.roleDeleted'))
                          }}
                        >
                          <i className="fa-solid fa-trash" aria-hidden="true" /> {t('serverCfg.deleteRole')}
                        </button>
                      )}
                      <button
                        className="btn btn--primary"
                        type="button"
                        disabled={busy || !server || !roleName.trim()}
                        onClick={() => {
                          if (!server) return
                          if (selectedRoleId === 'new') {
                            void run(async () => {
                              const created = await createServerRole(server.id, {
                                name: roleName,
                                color: roleColor,
                                permissions: rolePerms,
                              })
                              await recordAuditLog({
                                serverId: server.id,
                                actorId: user?.id,
                                action: 'role.create',
                                category: 'role',
                                targetLabel: created.name,
                                details: {
                                  color: created.color,
                                  permissionsCount: created.permissions.length,
                                },
                              })
                              await refreshRolesAndMembers(server.id)
                              selectRole(created)
                            }, t('serverCfg.roleCreated'))
                          } else {
                            void run(async () => {
                              await updateServerRole(selectedRoleId, {
                                name: roleName,
                                color: roleColor,
                                permissions: rolePerms,
                              })
                              await recordAuditLog({
                                serverId: server.id,
                                actorId: user?.id,
                                action: 'role.update',
                                category: 'role',
                                targetLabel: roleName.trim(),
                                details: {
                                  color: roleColor,
                                  permissionsCount: rolePerms.length,
                                },
                              })
                              await refreshRolesAndMembers(server.id)
                            }, t('serverCfg.roleUpdated'))
                          }
                        }}
                      >
                        <i className="fa-solid fa-check" aria-hidden="true" />{' '}
                        {selectedRoleId === 'new' ? t('serverCfg.createRoleBtn') : t('serverCfg.saveChangesBtn')}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )
          })()}

          {tab === 'discover' && server && (
            <section className="settings-section">
              <h3>{t('serverCfg.tabDiscover')}</h3>
              <p className="settings-lead">{t('serverCfg.discoverLead')}</p>

              <div className="role-perm-switch">
                <div>
                  <strong>{t('serverCfg.discoverToggle')}</strong>
                  <small>{t('serverCfg.discoverToggleDesc')}</small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={discoverOn}
                  aria-label={t('serverCfg.discoverToggle')}
                  className={`settings-toggle ${discoverOn ? 'is-on' : ''}`}
                  disabled={busy}
                  onClick={() => {
                    const next = !discoverOn
                    void run(async () => {
                      await updateServer(server.id, { discover_enabled: next })
                      setDiscoverOn(next)
                      await recordAuditLog({
                        serverId: server.id,
                        actorId: user?.id,
                        action: next ? 'server.discover_on' : 'server.discover_off',
                        category: 'server',
                        targetLabel: server.name,
                      })
                    },
                        next ? t('serverCfg.discoverAdded') : t('serverCfg.discoverRemoved'),
                      )
                  }}
                >
                  <span />
                </button>
              </div>

              <div className="discover-preview">
                <DiscoverServerCard
                  server={{
                    id: server.id,
                    name: name.trim() || server.name,
                    description: description.trim() || null,
                    icon_url: iconUrl.trim() || null,
                    banner_url: server.banner_url ?? null,
                    member_count: members.length,
                    online_count: null,
                    is_member: true,
                  }}
                />
              </div>
              <p className="settings-footnote">{t('serverCfg.discoverFootnote')}</p>
            </section>
          )}

          {tab === 'emojis' && server && (
            <ServerEmojisPanel server={server} canEdit={canManageExpressions} />
          )}
          {tab === 'audit' && server && canViewAuditLog && <AuditLogPanel serverId={server.id} />}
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
  const { t } = useI18n()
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
        aria-label={t('createChannel.categoryName')}
        maxLength={40}
      />
      <button
        className="icon-button"
        type="button"
        title={t('crop.save')}
        aria-label={t('serverCfg.saveCategoryAria')}
        disabled={busy || name.trim().length < 2}
        onClick={() => onSave(name.trim())}
      >
        <i className="fa-solid fa-check" aria-hidden="true" />
      </button>
      <button
        className="icon-button icon-button--danger"
        type="button"
        title={t('serverCfg.deleteShort')}
        aria-label={t('serverCfg.deleteCategoryAria')}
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
  categories: ChannelCategory[]
  busy: boolean
  isFirst: boolean
  isLast: boolean
  dragging: boolean
  dragOver: boolean
  onDragStart: () => void
  onDragOver: () => void
  onDrop: () => void
  onDragEnd: () => void
  onMove: (delta: -1 | 1) => void
  onSave: (patch: Partial<Pick<Channel, 'name' | 'topic' | 'category_id'>>) => void
  onDelete: () => void
}

function ChannelRow({
  channel,
  categories,
  busy,
  isFirst,
  isLast,
  dragging,
  dragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onSave,
  onDelete,
}: ChannelRowProps) {
  const { t } = useI18n()
  const [name, setName] = useState(channel.name)
  const [topic, setTopic] = useState(channel.topic ?? '')
  const [categoryId, setCategoryId] = useState(channel.category_id ?? '')

  useEffect(() => {
    setName(channel.name)
    setTopic(channel.topic ?? '')
    setCategoryId(channel.category_id ?? '')
  }, [channel.name, channel.topic, channel.category_id])

  function submit() {
    if (name.trim().length < 2) return
    onSave({
      name: name.trim(),
      topic: topic.trim() || null,
      category_id: categoryId || null,
    })
  }

  return (
    <div
      className={`settings-channel-row settings-channel-row--drag ${dragging ? 'is-dragging' : ''} ${dragOver ? 'is-drag-over' : ''}`}
      draggable={!busy}
      onDragStart={onDragStart}
      onDragOver={(e) => {
        e.preventDefault()
        onDragOver()
      }}
      onDrop={(e) => {
        e.preventDefault()
        onDrop()
      }}
      onDragEnd={onDragEnd}
    >
      <span className="settings-channel-row__grip" title={t('serverCfg.dragSortTitle')} aria-hidden="true">
        <i className="fa-solid fa-grip-vertical" />
      </span>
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
        aria-label={t('serverCfg.channelNameAria')}
        maxLength={40}
      />
      <input
        className="settings-inline-input settings-inline-input--topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
        }}
        placeholder={t('serverCfg.topicPlaceholder')}
        aria-label={t('serverCfg.channelTopicAria')}
        maxLength={120}
      />
      {categories.length > 0 && (
        <select
          className="settings-select settings-select--compact"
          value={categoryId}
          aria-label={t('serverCfg.channelCategoryAria')}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">{t('serverCfg.uncategorized')}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      )}
      <button
        className="icon-button"
        type="button"
        title={t('serverCfg.moveUp')}
        aria-label={t('serverCfg.moveUp')}
        disabled={busy || isFirst}
        onClick={() => onMove(-1)}
      >
        <i className="fa-solid fa-chevron-up" aria-hidden="true" />
      </button>
      <button
        className="icon-button"
        type="button"
        title={t('serverCfg.moveDown')}
        aria-label={t('serverCfg.moveDown')}
        disabled={busy || isLast}
        onClick={() => onMove(1)}
      >
        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
      </button>
      <button
        className="icon-button"
        type="button"
        title={t('serverCfg.saveChannelAria')}
        aria-label={t('serverCfg.saveChannelAria')}
        disabled={busy || name.trim().length < 2}
        onClick={submit}
      >
        <i className="fa-solid fa-check" aria-hidden="true" />
      </button>
      <button
        className="icon-button icon-button--danger"
        type="button"
        title={t('serverCfg.deleteShort')}
        aria-label={t('serverCfg.deleteChannelAria')}
        disabled={busy}
        onClick={onDelete}
      >
        <i className="fa-solid fa-trash" aria-hidden="true" />
      </button>
    </div>
  )
}
