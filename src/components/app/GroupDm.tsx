import { useState } from 'react'
import type { FormEvent } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import type { GroupDm } from '@/lib/group-dm'
import type { FriendView } from '@/lib/social'

interface GroupConfirmModalProps {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

function GroupConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: GroupConfirmModalProps) {
  const { t } = useI18n()
  return (
    <Overlay
      open={open}
      onClose={() => {
        if (!busy) onCancel()
      }}
      labelledBy="group-confirm-title"
      className="settings-modal compact-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('groupDm.eyebrow')}</span>
          <h2 id="group-confirm-title">{title}</h2>
        </div>
        <button
          className="modal-close"
          type="button"
          aria-label={t('common.close')}
          disabled={busy}
          onClick={onCancel}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>
      <div className="compact-modal__body">
        <p className="compact-modal__text">{body}</p>
        <div className="compact-modal__actions">
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn--danger" disabled={busy} onClick={onConfirm}>
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {t('groupDm.working')}
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

interface CreateGroupDmModalProps {
  open: boolean
  friends: FriendView[]
  busy: boolean
  onClose: () => void
  onCreate: (name: string, memberIds: string[]) => Promise<boolean>
}

export function CreateGroupDmModal({
  open,
  friends,
  busy,
  onClose,
  onCreate,
}: CreateGroupDmModalProps) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  function resetAndClose() {
    setName('')
    setSelected(new Set())
    onClose()
  }

  function toggleMember(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else if (next.size < 9) next.add(id)
      return next
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const created = await onCreate(name, [...selected])
    if (created) resetAndClose()
  }

  const canSubmit = name.trim().length >= 1 && selected.size >= 1 && !busy

  return (
    <Overlay
      open={open}
      onClose={() => {
        if (!busy) resetAndClose()
      }}
      labelledBy="create-group-title"
      className="settings-modal compact-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('groupDm.eyebrow')}</span>
          <h2 id="create-group-title">{t('groupDm.createTitle')}</h2>
        </div>
        <button
          className="modal-close"
          type="button"
          aria-label={t('common.close')}
          disabled={busy}
          onClick={resetAndClose}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>
      <form onSubmit={(event) => void handleSubmit(event)}>
        <div className="compact-modal__body">
          <label className="group-form__label" htmlFor="group-dm-name">
            {t('groupDm.nameLabel')}
          </label>
          <input
            id="group-dm-name"
            className="group-form__input"
            type="text"
            value={name}
            maxLength={60}
            placeholder={t('groupDm.namePlaceholder')}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
          />
          <p className="group-form__label group-form__label--row">
            <span>{t('groupDm.membersLabel')}</span>
            <span>{t('groupDm.selectedCount').replace('{n}', String(selected.size))}</span>
          </p>
          <div className="group-form__member-list">
            {friends.length === 0 && (
              <p className="settings-footnote">{t('groupDm.noFriendsToAdd')}</p>
            )}
            {friends.map((friend) => (
              <label key={friend.id} className="group-form__member">
                <input
                  type="checkbox"
                  checked={selected.has(friend.id)}
                  disabled={busy || (!selected.has(friend.id) && selected.size >= 9)}
                  onChange={() => toggleMember(friend.id)}
                />
                <Avatar
                  className={`dm-list__avatar status-${friend.status}`}
                  src={friend.avatar_url}
                  name={friend.display_name}
                  size={32}
                />
                <span className="dm-list__names">
                  <strong>{friend.display_name}</strong>
                  <small>@{friend.username}</small>
                </span>
              </label>
            ))}
          </div>
          <div className="compact-modal__actions">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={busy}
              onClick={resetAndClose}
            >
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
              {busy ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                  {t('groupDm.working')}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-users" aria-hidden="true" /> {t('groupDm.createSubmit')}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </Overlay>
  )
}

type PendingConfirm =
  | { kind: 'leave' }
  | { kind: 'delete' }
  | { kind: 'remove'; member: FriendView }
  | null

interface GroupMembersPanelProps {
  group: GroupDm | null
  currentUserId: string | null
  candidates: FriendView[]
  busy: boolean
  onClose: () => void
  onRename: (name: string) => Promise<void>
  onAdd: (userId: string) => Promise<void>
  onRemove: (userId: string) => Promise<void>
  onLeave: () => Promise<void>
  onDelete: () => Promise<void>
}

export function GroupMembersPanel({
  group,
  currentUserId,
  candidates,
  busy,
  onClose,
  onRename,
  onAdd,
  onRemove,
  onLeave,
  onDelete,
}: GroupMembersPanelProps) {
  const { t } = useI18n()
  const [pending, setPending] = useState<PendingConfirm>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')

  if (!group) return null
  const isOwner = group.ownerId === currentUserId

  async function runConfirm(action: () => Promise<void>) {
    setConfirmBusy(true)
    try {
      await action()
      setPending(null)
    } catch {
      // Hata bildirimi sayfa notice alanında; onay modalı açık kalsın.
    } finally {
      setConfirmBusy(false)
    }
  }

  function confirmBody(): string {
    if (pending?.kind === 'leave')
      return isOwner ? t('groupDm.leaveBodyOwner') : t('groupDm.leaveBodyMember')
    if (pending?.kind === 'delete') return t('groupDm.deleteBody')
    if (pending?.kind === 'remove')
      return t('groupDm.removeBody').replace('{name}', pending.member.display_name)
    return ''
  }

  function confirmTitle(): string {
    if (pending?.kind === 'leave') return t('groupDm.leaveTitle')
    if (pending?.kind === 'delete') return t('groupDm.deleteTitle')
    if (pending?.kind === 'remove') return t('groupDm.removeTitle')
    return ''
  }

  function confirmLabel(): string {
    if (pending?.kind === 'leave') return t('groupDm.leaveConfirm')
    if (pending?.kind === 'delete') return t('groupDm.deleteConfirm')
    if (pending?.kind === 'remove') return t('groupDm.removeConfirm')
    return t('common.confirm')
  }

  async function handleConfirm() {
    if (!pending) return
    if (pending.kind === 'leave') await runConfirm(onLeave)
    else if (pending.kind === 'delete') await runConfirm(onDelete)
    else await runConfirm(() => onRemove(pending.member.id))
  }

  async function handleRename(event: FormEvent) {
    event.preventDefault()
    await onRename(nameDraft)
    setEditingName(false)
  }

  return (
    <>
      <button
        type="button"
        className="group-panel__backdrop"
        aria-label={t('groupDm.closePanel')}
        onClick={onClose}
      />
      <aside className="group-panel" aria-label={t('groupDm.membersTitle')}>
        <header className="group-panel__head">
          <div>
            <strong>{group.name}</strong>
            <small>
              {t('groupDm.memberCount').replace('{n}', String(group.members.length))}
            </small>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={t('groupDm.closePanel')}
            title={t('groupDm.closePanel')}
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>

        {isOwner &&
          (editingName ? (
            <form className="group-panel__rename" onSubmit={(event) => void handleRename(event)}>
              <input
                type="text"
                value={nameDraft}
                maxLength={60}
                aria-label={t('groupDm.nameLabel')}
                onChange={(event) => setNameDraft(event.target.value)}
                disabled={busy}
              />
              <button type="submit" className="btn btn--primary" disabled={busy || !nameDraft.trim()}>
                {t('groupDm.saveName')}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={busy}
                onClick={() => setEditingName(false)}
              >
                {t('common.cancel')}
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="btn btn--ghost group-panel__rename-btn"
              disabled={busy}
              onClick={() => {
                setNameDraft(group.name)
                setEditingName(true)
              }}
            >
              <i className="fa-solid fa-pen" aria-hidden="true" /> {t('groupDm.rename')}
            </button>
          ))}

        <h4 className="group-panel__section">{t('groupDm.membersTitle')}</h4>
        <ul className="group-panel__members">
          {group.members.map((member) => {
            const memberIsOwner = member.id === group.ownerId
            const isSelf = member.id === currentUserId
            return (
              <li key={member.id} className="group-panel__member">
                <Avatar
                  className={`dm-list__avatar status-${member.status}`}
                  src={member.avatar_url}
                  name={member.display_name}
                  status={member.status}
                  showStatus
                  size={36}
                />
                <span className="dm-list__names">
                  <strong>
                    {member.display_name}
                    {memberIsOwner && (
                      <i
                        className="fa-solid fa-crown group-panel__crown"
                        title={t('groupDm.crownTitle')}
                        aria-label={t('groupDm.crownTitle')}
                      />
                    )}
                  </strong>
                  <small>@{member.username}</small>
                </span>
                {isOwner && !isSelf && (
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    title={t('groupDm.removeMember')}
                    aria-label={`${t('groupDm.removeMember')} · ${member.display_name}`}
                    disabled={busy}
                    onClick={() => setPending({ kind: 'remove', member })}
                  >
                    <i className="fa-solid fa-user-minus" aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        {isOwner && (
          <>
            <h4 className="group-panel__section">{t('groupDm.addMember')}</h4>
            {candidates.length === 0 ? (
              <p className="settings-footnote">{t('groupDm.addMemberEmpty')}</p>
            ) : (
              <ul className="group-panel__members">
                {candidates.map((candidate) => (
                  <li key={candidate.id} className="group-panel__member">
                    <Avatar
                      className={`dm-list__avatar status-${candidate.status}`}
                      src={candidate.avatar_url}
                      name={candidate.display_name}
                      size={36}
                    />
                    <span className="dm-list__names">
                      <strong>{candidate.display_name}</strong>
                      <small>@{candidate.username}</small>
                    </span>
                    <button
                      type="button"
                      className="icon-button"
                      title={t('groupDm.addMember')}
                      aria-label={`${t('groupDm.addMember')} · ${candidate.display_name}`}
                      disabled={busy}
                      onClick={() => void onAdd(candidate.id)}
                    >
                      <i className="fa-solid fa-user-plus" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <div className="group-panel__actions">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={busy}
            onClick={() => setPending({ kind: 'leave' })}
          >
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />{' '}
            {t('groupDm.leaveGroup')}
          </button>
          {isOwner && (
            <button
              type="button"
              className="btn btn--danger"
              disabled={busy}
              onClick={() => setPending({ kind: 'delete' })}
            >
              <i className="fa-solid fa-trash-can" aria-hidden="true" /> {t('groupDm.deleteGroup')}
            </button>
          )}
        </div>
      </aside>

      <GroupConfirmModal
        open={pending !== null}
        title={confirmTitle()}
        body={confirmBody()}
        confirmLabel={confirmLabel()}
        busy={confirmBusy}
        onCancel={() => setPending(null)}
        onConfirm={() => void handleConfirm()}
      />
    </>
  )
}
