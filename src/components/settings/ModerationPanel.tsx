import { useCallback, useEffect, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import {
  REPORT_CATEGORIES,
  banMember,
  loadModerationLog,
  loadReportQueue,
  loadTeam,
  moderatorDeleteReportedMessage,
  reportCategoryLabelKey,
  reportSubcategoryLabelKey,
  searchPlatformMembers,
  setMemberPlatformRole,
  setReportStatus,
  subscribeToReports,
  unbanMember,
  isBanActive,
  type MessageReport,
  type ModerationLogEntry,
  type ModerationMember,
  type ReportStatus,
  type TeamMember,
} from '@/lib/moderation'
import type { PlatformRole } from '@/types/profile'

type SubTab = 'queue' | 'members' | 'team' | 'log'
type QueueFilter = ReportStatus | 'all'

interface BanDraft {
  memberId: string
  memberName: string
  category: string
  subcategory: string
  reason: string
  days: string
}

const PAGE_SIZE = 30

export function ModerationPanel() {
  const { profile } = useAuth()
  const { t, language } = useI18n()
  const [subTab, setSubTab] = useState<SubTab>('queue')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const isOwner = profile?.platform_role === 'owner'

  const locale = localeForLanguage(language)
  const fmtDate = (value: string) => new Date(value).toLocaleString(locale)

  function roleLabel(role: PlatformRole | string): string {
    if (role === 'owner') return t('mod.roleOwner')
    if (role === 'admin') return t('mod.roleAdmin')
    if (role === 'moderator') return t('mod.roleModerator')
    return t('mod.roleMember')
  }

  function categoryText(report: MessageReport): string {
    const catKey = reportCategoryLabelKey(report.category)
    const subKey = reportSubcategoryLabelKey(report.category, report.subcategory)
    return [catKey ? t(catKey) : report.category, subKey ? t(subKey) : report.subcategory]
      .filter(Boolean)
      .join(' · ')
  }

  // ---- Bildirim kuyruğu ----
  const [filter, setFilter] = useState<QueueFilter>('pending')
  const [queue, setQueue] = useState<MessageReport[]>([])
  const [queueLoading, setQueueLoading] = useState(true)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const loadQueue = useCallback(
    async (nextFilter: QueueFilter, offset: number, append: boolean) => {
      try {
        const rows = await loadReportQueue(nextFilter, PAGE_SIZE, offset)
        setQueue((current) => (append ? [...current, ...rows] : rows))
        return rows
      } catch (cause) {
        setNotice({ kind: 'error', text: errorMessage(cause, t('mod.queue')) })
        return []
      }
    },
    [t],
  )

  useEffect(() => {
    let active = true
    setQueueLoading(true)
    void loadQueue(filter, 0, false).finally(() => {
      if (active) setQueueLoading(false)
    })
    const unsubscribe = subscribeToReports(() => {
      if (subTab === 'queue') void loadQueue(filter, 0, false)
    })
    return () => {
      active = false
      unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, subTab])

  async function review(report: MessageReport, status: 'approved' | 'rejected', deleteMessage: boolean) {
    const key = `${status}:${report.id}`
    setBusyKey(key)
    setNotice(null)
    try {
      await setReportStatus(report.id, status, notes[report.id] ?? '')
      if (status === 'approved' && deleteMessage) {
        await moderatorDeleteReportedMessage(report.id)
      }
      await loadQueue(filter, 0, false)
      setNotice({
        kind: 'ok',
        text: status === 'approved' ? t('mod.approved') : t('mod.rejected'),
      })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('mod.queue')) })
    } finally {
      setBusyKey(null)
    }
  }

  // ---- Üyeler ----
  const [memberQuery, setMemberQuery] = useState('')
  const [members, setMembers] = useState<ModerationMember[]>([])
  const [membersLoading, setMembersLoading] = useState(false)

  const loadMembers = useCallback(
    async (query: string) => {
      setMembersLoading(true)
      try {
        setMembers(await searchPlatformMembers(query))
      } catch (cause) {
        setNotice({ kind: 'error', text: errorMessage(cause, t('mod.members')) })
      } finally {
        setMembersLoading(false)
      }
    },
    [t],
  )

  useEffect(() => {
    if (subTab === 'members') void loadMembers(memberQuery)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab])

  // ---- Ekip / geçmiş ----
  const [team, setTeam] = useState<TeamMember[]>([])
  const [log, setLog] = useState<ModerationLogEntry[]>([])

  useEffect(() => {
    if (subTab === 'team') {
      void loadTeam().then(setTeam).catch((cause) => {
        setNotice({ kind: 'error', text: errorMessage(cause, t('mod.team')) })
      })
    }
    if (subTab === 'log') {
      void loadModerationLog(60).then(setLog).catch((cause) => {
        setNotice({ kind: 'error', text: errorMessage(cause, t('mod.log')) })
      })
    }
  }, [subTab, t])

  async function handleSetRole(member: TeamMember, role: Exclude<PlatformRole, 'owner'>) {
    try {
      await setMemberPlatformRole(member.id, role)
      setTeam(await loadTeam())
      setNotice({ kind: 'ok', text: t('mod.setRole') })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('mod.setRole')) })
    }
  }

  // ---- Ban formu ----
  const [banDraft, setBanDraft] = useState<BanDraft | null>(null)

  function openBan(memberId: string, memberName: string, category = '', subcategory = '') {
    setBanDraft({ memberId, memberName, category, subcategory, reason: '', days: 'permanent' })
  }

  async function applyBan() {
    if (!banDraft || !banDraft.category || !banDraft.subcategory || !banDraft.reason.trim()) return
    setBusyKey('ban')
    try {
      await banMember(
        banDraft.memberId,
        banDraft.category,
        banDraft.subcategory,
        banDraft.reason,
        banDraft.days === 'permanent' ? null : Number(banDraft.days),
      )
      setNotice({ kind: 'ok', text: t('mod.bannedOk') })
      setBanDraft(null)
      if (subTab === 'members') await loadMembers(memberQuery)
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('mod.ban')) })
    } finally {
      setBusyKey(null)
    }
  }

  async function applyUnban(member: ModerationMember) {
    setBusyKey(`unban:${member.id}`)
    try {
      await unbanMember(member.id)
      setNotice({ kind: 'ok', text: t('mod.unbannedOk') })
      await loadMembers(memberQuery)
      setTeam(await loadTeam())
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('mod.unban')) })
    } finally {
      setBusyKey(null)
    }
  }

  const pendingCount = queue.filter((item) => item.status === 'pending').length
  const banCategoryMeta = REPORT_CATEGORIES.find((item) => item.slug === banDraft?.category)

  return (
    <section className="settings-section moderation">
      <h3>
        <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t('mod.tab')}
      </h3>
      <p className="settings-lead">
        {t('mod.pendingCount').replace('{n}', String(pendingCount))}
      </p>

      {notice && (
        <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
          <span>{notice.text}</span>
        </div>
      )}

      <div className="moderation-tabs" role="tablist" aria-label={t('mod.tab')}>
        {(
          [
            ['queue', 'mod.queue', 'fa-flag'],
            ['members', 'mod.members', 'fa-users'],
            ['team', 'mod.team', 'fa-user-shield'],
            ['log', 'mod.log', 'fa-clock-rotate-left'],
          ] as Array<[SubTab, 'mod.queue' | 'mod.members' | 'mod.team' | 'mod.log', string]>
        ).map(([key, labelKey, icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={subTab === key}
            className={`moderation-tab ${subTab === key ? 'is-active' : ''}`}
            onClick={() => setSubTab(key)}
          >
            <i className={`fa-solid ${icon}`} aria-hidden="true" /> {t(labelKey)}
            {key === 'queue' && pendingCount > 0 && (
              <span className="moderation-tab__badge">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {banDraft && (
        <form
          className="moderation-ban-form"
          onSubmit={(event) => {
            event.preventDefault()
            void applyBan()
          }}
        >
          <h4>
            <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')} ·{' '}
            {banDraft.memberName}
          </h4>
          <label className="field">
            <span className="field__label">{t('mod.category')}</span>
            <select
              className="settings-select"
              value={banDraft.category}
              required
              onChange={(event) =>
                setBanDraft({ ...banDraft, category: event.target.value, subcategory: '' })
              }
            >
              <option value="" disabled>
                {t('report.categoryLabel')}
              </option>
              {REPORT_CATEGORIES.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {t(item.labelKey)}
                </option>
              ))}
            </select>
          </label>
          {banCategoryMeta && (
            <label className="field">
              <span className="field__label">{t('mod.subcategory')}</span>
              <select
                className="settings-select"
                value={banDraft.subcategory}
                required
                onChange={(event) => setBanDraft({ ...banDraft, subcategory: event.target.value })}
              >
                <option value="" disabled>
                  {t('report.subcategoryLabel')}
                </option>
                {banCategoryMeta.subs.map((sub) => (
                  <option key={sub.slug} value={sub.slug}>
                    {t(sub.labelKey)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span className="field__label">{t('mod.banDuration')}</span>
            <select
              className="settings-select"
              value={banDraft.days}
              onChange={(event) => setBanDraft({ ...banDraft, days: event.target.value })}
            >
              <option value="1">{t('mod.day1')}</option>
              <option value="7">{t('mod.days7')}</option>
              <option value="30">{t('mod.days30')}</option>
              <option value="permanent">{t('mod.permanentBan')}</option>
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('mod.banReason')}</span>
            <textarea
              value={banDraft.reason}
              rows={3}
              maxLength={500}
              required
              placeholder={t('mod.banReasonPh')}
              onChange={(event) => setBanDraft({ ...banDraft, reason: event.target.value })}
            />
          </label>
          <div className="moderation-ban-form__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setBanDraft(null)}
              disabled={busyKey === 'ban'}
            >
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--danger" disabled={busyKey === 'ban'}>
              <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.applyBan')}
            </button>
          </div>
        </form>
      )}

      {subTab === 'queue' && (
        <div>
          <div className="moderation-filters" role="tablist" aria-label={t('mod.queue')}>
            {(
              [
                ['pending', 'dm.pendingLabel'],
                ['all', 'dm.filterAll'],
                ['approved', 'mod.approved'],
                ['rejected', 'mod.rejected'],
              ] as Array<[QueueFilter, 'dm.pendingLabel' | 'dm.filterAll' | 'mod.approved' | 'mod.rejected']>
            ).map(([key, labelKey]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`moderation-filter ${filter === key ? 'is-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>

          {queueLoading ? (
            <p className="settings-footnote">{t('mod.loading')}</p>
          ) : queue.length === 0 ? (
            <p className="settings-footnote">
              {filter === 'pending' ? t('mod.queueEmpty') : t('mod.queueEmptyAll')}
            </p>
          ) : (
            <>
              <div className="moderation-queue">
                {queue.map((report) => (
                  <article key={report.id} className="moderation-card">
                    <div className="moderation-card__head">
                      <span className={`my-report-card__status is-${report.status}`}>
                        {report.status === 'approved'
                          ? t('mod.approved')
                          : report.status === 'rejected'
                            ? t('mod.rejected')
                            : t('dm.pendingLabel')}
                      </span>
                      <time>{fmtDate(report.created_at)}</time>
                    </div>
                    <p className="moderation-card__excerpt">“{report.message_excerpt}”</p>
                    <p className="moderation-card__meta">{categoryText(report)}</p>
                    {report.reason && (
                      <p className="settings-footnote">{report.reason}</p>
                    )}
                    <p className="moderation-card__people">
                      <span>
                        {t('mod.reportedBy')}:{' '}
                        <strong>
                          {report.reporter_name ?? '-'}
                          {report.reporter_username ? ` @${report.reporter_username}` : ''}
                        </strong>
                      </span>
                      <span>
                        {t('mod.reportedMember')}:{' '}
                        <strong>
                          {report.reported_name ?? '-'}
                          {report.reported_username ? ` @${report.reported_username}` : ''}
                        </strong>
                      </span>
                      {(report.server_name || report.channel_name) && (
                        <span>
                          {report.server_name ?? ''}
                          {report.channel_name ? ` · #${report.channel_name}` : ''}
                        </span>
                      )}
                    </p>
                    {report.status === 'pending' ? (
                      <>
                        <label className="field">
                          <input
                            value={notes[report.id] ?? ''}
                            maxLength={300}
                            placeholder={t('mod.reviewNote')}
                            onChange={(event) =>
                              setNotes({ ...notes, [report.id]: event.target.value })
                            }
                          />
                        </label>
                        <div className="moderation-card__actions">
                          <button
                            type="button"
                            className="btn btn--ghost"
                            disabled={busyKey !== null}
                            onClick={() => void review(report, 'rejected', false)}
                          >
                            <i className="fa-solid fa-xmark" aria-hidden="true" /> {t('mod.reject')}
                          </button>
                          <button
                            type="button"
                            className="btn btn--primary"
                            disabled={busyKey !== null}
                            onClick={() => void review(report, 'approved', false)}
                          >
                            <i className="fa-solid fa-check" aria-hidden="true" /> {t('mod.approve')}
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger"
                            disabled={busyKey !== null}
                            onClick={() => void review(report, 'approved', true)}
                          >
                            <i className="fa-solid fa-trash-can" aria-hidden="true" />{' '}
                            {t('mod.approveDelete')}
                          </button>
                          <button
                            type="button"
                            className="btn btn--ghost"
                            onClick={() =>
                              openBan(
                                report.reported_user_id,
                                report.reported_name ?? report.reported_username ?? '-',
                                report.category,
                                report.subcategory,
                              )
                            }
                          >
                            <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="settings-footnote">
                        {t('mod.reviewedBy')}: {report.reviewer_name ?? '-'}
                        {report.review_note ? ` · ${report.review_note}` : ''}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              <button
                type="button"
                className="btn btn--ghost settings-action"
                onClick={() => void loadQueue(filter, queue.length, true)}
              >
                {t('mod.loadMore')}
              </button>
            </>
          )}
        </div>
      )}

      {subTab === 'members' && (
        <div>
          <form
            className="moderation-search"
            onSubmit={(event) => {
              event.preventDefault()
              void loadMembers(memberQuery)
            }}
          >
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input
              type="search"
              value={memberQuery}
              placeholder={t('mod.searchMembers')}
              aria-label={t('mod.searchMembers')}
              onChange={(event) => setMemberQuery(event.target.value)}
            />
            <button type="submit" className="btn btn--ghost">
              {t('common.search')}
            </button>
          </form>

          {membersLoading ? (
            <p className="settings-footnote">{t('mod.loading')}</p>
          ) : members.length === 0 ? (
            <p className="settings-footnote">{t('mod.noMembers')}</p>
          ) : (
            <div className="moderation-members">
              {members.map((member) => {
                const banned = isBanActive(member)
                return (
                  <div key={member.id} className="moderation-member">
                    <Avatar
                      src={member.avatar_url}
                      name={member.display_name}
                      size={38}
                    />
                    <div className="moderation-member__meta">
                      <strong>
                        {member.display_name}{' '}
                        <span
                          className={`moderation-role moderation-role--${member.platform_role}`}
                        >
                          {roleLabel(member.platform_role)}
                        </span>
                        {banned && (
                          <span className="moderation-role moderation-role--banned">
                            {t('mod.bannedBadge')}
                          </span>
                        )}
                      </strong>
                      <small>
                        @{member.username} · {fmtDate(member.created_at)}
                        {member.pending_reports > 0
                          ? ` · ${t('mod.pendingCount').replace('{n}', String(member.pending_reports))}`
                          : ''}
                      </small>
                      {banned && (
                        <small>
                          {t('mod.banUntil')}:{' '}
                          {member.ban_until ? fmtDate(member.ban_until) : t('mod.permanent')}
                        </small>
                      )}
                    </div>
                    <div className="moderation-member__actions">
                      {banned ? (
                        <button
                          type="button"
                          className="btn btn--ghost"
                          disabled={busyKey !== null}
                          onClick={() => void applyUnban(member)}
                        >
                          <i className="fa-solid fa-lock-open" aria-hidden="true" />{' '}
                          {t('mod.unban')}
                        </button>
                      ) : (
                        member.platform_role !== 'owner' && (
                          <button
                            type="button"
                            className="btn btn--danger"
                            onClick={() =>
                              openBan(member.id, member.display_name)
                            }
                          >
                            <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'team' && (
        <div>
          {!isOwner && <p className="settings-footnote">{t('mod.ownerOnlyNote')}</p>}
          {team.length === 0 ? (
            <p className="settings-footnote">{t('mod.teamEmpty')}</p>
          ) : (
            <div className="moderation-members">
              {team.map((member) => (
                <div key={member.id} className="moderation-member">
                  <Avatar src={member.avatar_url} name={member.display_name} size={38} />
                  <div className="moderation-member__meta">
                    <strong>
                      {member.display_name}{' '}
                      <span className={`moderation-role moderation-role--${member.platform_role}`}>
                        {roleLabel(member.platform_role)}
                      </span>
                    </strong>
                    <small>@{member.username}</small>
                  </div>
                  {isOwner && member.platform_role !== 'owner' && (
                    <label className="moderation-member__role-edit">
                      <span className="visually-hidden">{t('mod.setRole')}</span>
                      <select
                        className="settings-select settings-select--compact"
                        value={member.platform_role}
                        onChange={(event) =>
                          void handleSetRole(
                            member,
                            event.target.value as Exclude<PlatformRole, 'owner'>,
                          )
                        }
                      >
                        <option value="member">{t('mod.roleMember')}</option>
                        <option value="moderator">{t('mod.roleModerator')}</option>
                        <option value="admin">{t('mod.roleAdmin')}</option>
                      </select>
                    </label>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'log' && (
        <div>
          {log.length === 0 ? (
            <p className="settings-footnote">{t('mod.logEmpty')}</p>
          ) : (
            <div className="moderation-log">
              {log.map((entry) => (
                <div key={entry.id} className="moderation-log__row">
                  <i
                    className={`fa-solid ${
                      entry.action === 'ban'
                        ? 'fa-gavel'
                        : entry.action === 'unban'
                          ? 'fa-lock-open'
                          : entry.action === 'role_change'
                            ? 'fa-user-shield'
                            : entry.action === 'message_deleted'
                              ? 'fa-trash-can'
                              : 'fa-flag'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <strong>
                      {entry.action === 'ban'
                        ? t('mod.actionBan')
                        : entry.action === 'unban'
                          ? t('mod.actionUnban')
                          : entry.action === 'role_change'
                            ? t('mod.actionRole')
                            : entry.action === 'report_approved'
                              ? t('mod.actionApproved')
                              : entry.action === 'report_rejected'
                                ? t('mod.actionRejected')
                                : entry.action === 'message_deleted'
                                  ? t('mod.actionDeleted')
                                  : entry.action}
                    </strong>
                    <small>
                      {entry.actor_name ?? '-'} → {entry.target_name ?? '-'} ·{' '}
                      {fmtDate(entry.created_at)}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
