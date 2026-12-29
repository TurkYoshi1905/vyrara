import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { BanModal, type BanTarget } from '@/components/moderation/BanModal'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { formatMessageDateTime } from '@/lib/format'
import {
  REPORT_CATEGORIES,
  isBanActive,
  isModeratorRole,
  platformRoleRank,
  loadModerationLogPage,
  loadModerationOverview,
  loadTeam,
  moderatorDeleteReportedMessage,
  searchMembersPage,
  setMemberPlatformRole,
  setReportStatus,
  subscribeToReports,
  unbanMember,
  loadReportQueuePage,
  type MessageReport,
  type ModerationLogEntry,
  type ModerationMember,
  type ModerationOverview,
  type ReportStatus,
  type TeamMember,
} from '@/lib/moderation'
import type { PlatformRole } from '@/types/profile'
import '@/styles/modpanel.css'

type Section = 'overview' | 'queue' | 'members' | 'team' | 'history' | 'audit'
const PAGE_SIZE = 25
const HISTORY_ACTIONS: readonly string[] = ['ban', 'unban', 'role_change']

function LoadingRows() {
  const { t } = useI18n()
  return (
    <p className="modpanel-empty-inline" role="status">
      <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> {t('mod.loading')}
    </p>
  )
}

function roleLabelKey(role: string): 'mod.roleMember' | 'mod.roleModerator' | 'mod.roleAdmin' | 'mod.roleOwner' {
  if (role === 'owner') return 'mod.roleOwner'
  if (role === 'admin') return 'mod.roleAdmin'
  if (role === 'moderator') return 'mod.roleModerator'
  return 'mod.roleMember'
}

export function ModPanelPage() {
  const { user, profile } = useAuth()
  const { t } = useI18n()
  const isModerator = isModeratorRole(profile?.platform_role)
  const isOwner = profile?.platform_role === 'owner'
  const [section, setSection] = useState<Section>('overview')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [banTarget, setBanTarget] = useState<BanTarget | null>(null)

  if (!isModerator) {
    return (
      <main className="modpanel-page">
        <section className="modpanel-empty">
          <span className="modpanel-empty__icon">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
          </span>
          <h1>{t('mod.unauthorizedTitle')}</h1>
          <p>{t('mod.unauthorizedBody')}</p>
          <Link className="btn btn--primary" to="/app">
            {t('mod.backToApp')}
          </Link>
        </section>
      </main>
    )
  }

  const sections: Array<{ key: Section; labelKey: 'mod.overview' | 'mod.queue' | 'mod.members' | 'mod.team' | 'mod.log' | 'mod.auditLog'; icon: string }> = [
    { key: 'overview', labelKey: 'mod.overview', icon: 'fa-chart-simple' },
    { key: 'queue', labelKey: 'mod.queue', icon: 'fa-flag' },
    { key: 'members', labelKey: 'mod.members', icon: 'fa-users' },
    { key: 'team', labelKey: 'mod.team', icon: 'fa-user-shield' },
    { key: 'history', labelKey: 'mod.log', icon: 'fa-clock-rotate-left' },
    { key: 'audit', labelKey: 'mod.auditLog', icon: 'fa-scroll' },
  ]

  return (
    <main className="modpanel-page">
      <header className="modpanel-head">
        <div>
          <span className="auth-eyebrow">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" /> Vyrara
          </span>
          <h1>{t('mod.tab')}</h1>
        </div>
        <Link className="btn btn--ghost" to="/app">
          <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('mod.backToApp')}
        </Link>
      </header>

      {notice && (
        <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
          <i
            className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
            aria-hidden="true"
          />
          <span>{notice.text}</span>
        </div>
      )}

      <nav className="modpanel-nav" aria-label={t('mod.tab')}>
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`modpanel-nav__item ${section === item.key ? 'is-active' : ''}`}
            aria-current={section === item.key ? 'true' : undefined}
            onClick={() => setSection(item.key)}
          >
            <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
            <span>{t(item.labelKey)}</span>
          </button>
        ))}
      </nav>

      {section === 'overview' && (
        <OverviewSection
          onOpenQueue={() => setSection('queue')}
          onError={(text) => setNotice({ kind: 'error', text })}
        />
      )}
      {section === 'queue' && (
        <QueueSection
          onBan={(target) => setBanTarget(target)}
          onNotice={setNotice}
        />
      )}
      {section === 'members' && (
        <MembersSection
          isOwner={isOwner}
          currentUserId={user?.id ?? null}
          currentPlatformRole={profile?.platform_role ?? null}
          onBan={(target) => setBanTarget(target)}
          onNotice={setNotice}
        />
      )}
      {section === 'team' && (
        <TeamSection isOwner={isOwner} currentUserId={user?.id ?? null} onNotice={setNotice} />
      )}
      {(section === 'history' || section === 'audit') && (
        <LogSection mode={section} onNotice={setNotice} />
      )}

      {banTarget && (
        <BanModal
          target={banTarget}
          onClose={() => setBanTarget(null)}
          onApplied={() => {
            setBanTarget(null)
            setNotice({ kind: 'ok', text: t('mod.bannedOk') })
            setSection((current) => (current === 'overview' ? 'members' : current))
          }}
        />
      )}
    </main>
  )
}

function OverviewSection({
  onOpenQueue,
  onError,
}: {
  onOpenQueue: () => void
  onError: (text: string) => void
}) {
  const { t } = useI18n()
  const [data, setData] = useState<ModerationOverview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    loadModerationOverview()
      .then((row) => {
        if (active) setData(row)
      })
      .catch((cause) => {
        if (active) onError(errorMessage(cause, t('mod.tab')))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return <LoadingRows />

  const cards: Array<{ icon: string; labelKey: 'mod.queue' | 'mod.reports24h' | 'mod.bans24h' | 'mod.actions24h' | 'mod.totalMembers' | 'mod.bannedNow'; value: number; action?: () => void }> = [
    { icon: 'fa-flag', labelKey: 'mod.queue', value: data?.pending_reports ?? 0, action: onOpenQueue },
    { icon: 'fa-envelope-open', labelKey: 'mod.reports24h', value: data?.reports_24h ?? 0 },
    { icon: 'fa-gavel', labelKey: 'mod.bans24h', value: data?.bans_24h ?? 0 },
    { icon: 'fa-bolt', labelKey: 'mod.actions24h', value: data?.actions_24h ?? 0 },
    { icon: 'fa-users', labelKey: 'mod.totalMembers', value: data?.total_members ?? 0 },
    { icon: 'fa-ban', labelKey: 'mod.bannedNow', value: data?.banned_now ?? 0 },
  ]

  return (
    <section className="modpanel-stats" aria-label={t('mod.overview')}>
      {cards.map((card) => (
        <div key={card.labelKey} className="modpanel-stat">
          <span className="modpanel-stat__icon">
            <i className={`fa-solid ${card.icon}`} aria-hidden="true" />
          </span>
          <div>
            <strong>{card.value}</strong>
            <span>{t(card.labelKey)}</span>
          </div>
          {card.action && (
            <button type="button" className="btn btn--ghost modpanel-stat__go" onClick={card.action}>
              {t('mod.details')}
            </button>
          )}
        </div>
      ))}
    </section>
  )
}

function QueueSection({
  onBan,
  onNotice,
}: {
  onBan: (target: BanTarget) => void
  onNotice: (notice: { kind: 'ok' | 'error'; text: string } | null) => void
}) {
  const { t } = useI18n()
  const [status, setStatus] = useState<ReportStatus | 'all'>('pending')
  const [category, setCategory] = useState<string>('all')
  const [rows, setRows] = useState<MessageReport[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<MessageReport | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const reloadRef = useRef<() => void>(() => undefined)

  const load = useCallback(
    async (nextStatus: ReportStatus | 'all', nextCategory: string, offset: number, append: boolean) => {
      try {
        const page = await loadReportQueuePage(
          nextStatus,
          nextCategory === 'all' ? null : nextCategory,
          PAGE_SIZE,
          offset,
        )
        setTotal(page.total)
        setRows((current) => (append ? [...current, ...page.rows] : page.rows))
        setSelected((current) => {
          if (!current) return null
          return page.rows.find((row) => row.id === current.id) ?? (append ? current : null)
        })
      } catch (cause) {
        onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
      }
    },
    [onNotice, t],
  )

  useEffect(() => {
    reloadRef.current = () => {
      void load(status, category, 0, false)
    }
  }, [load, status, category])

  useEffect(() => {
    let active = true
    setLoading(true)
    void load(status, category, 0, false).finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [load, status, category])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      reloadRef.current()
    }, 300)
    const unsubscribe = subscribeToReports(() => reloadRef.current())
    return () => {
      window.clearTimeout(timer)
      unsubscribe()
    }
  }, [])

  async function act(kind: 'approve' | 'reject' | 'delete') {
    if (!selected || busy) return
    setBusy(true)
    try {
      if (kind === 'delete') {
        await moderatorDeleteReportedMessage(selected.id)
        await setReportStatus(selected.id, 'approved', note)
      } else {
        await setReportStatus(selected.id, kind === 'approve' ? 'approved' : 'rejected', note)
      }
      onNotice({ kind: 'ok', text: t(kind === 'reject' ? 'mod.rejected' : 'mod.approved') })
      setSelected(null)
      setNote('')
      await load(status, category, 0, false)
    } catch (cause) {
      onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="modpanel-queue">
      <div className="modpanel-filters">
        <label className="field">
          <span className="field__label">{t('mod.status')}</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | 'all')}>
            <option value="pending">{t('mod.pendingStatus')}</option>
            <option value="all">{t('mod.allStatuses')}</option>
            <option value="approved">{t('mod.approved')}</option>
            <option value="rejected">{t('mod.rejected')}</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">{t('mod.category')}</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">{t('mod.allCategories')}</option>
            {REPORT_CATEGORIES.map((item) => (
              <option key={item.slug} value={item.slug}>
                {t(item.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <span className="modpanel-filters__count">
          {t('mod.pendingCount').replace('{n}', String(status === 'pending' ? total : rows.length))}
        </span>
      </div>

      <div className="modpanel-queue__layout">
        <div className="modpanel-list">
          {loading ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            <p className="modpanel-empty-inline">
              {status === 'pending' ? t('mod.queueEmpty') : t('mod.queueEmptyAll')}
            </p>
          ) : (
            <>
              {rows.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  className={`modpanel-row ${selected?.id === report.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelected(report)
                    setNote('')
                  }}
                >
                  <Avatar src={report.reported_avatar ?? null} name={report.reported_name ?? '?'} size={36} />
                  <span className="modpanel-row__main">
                    <strong>{report.reported_name ?? 'â€”'}</strong>
                    <small>
                      {report.category} Â· {report.subcategory} Â· {formatMessageDateTime(report.created_at)}
                    </small>
                    <span className="modpanel-row__excerpt">{report.message_excerpt}</span>
                  </span>
                  <span className={`modpanel-badge modpanel-badge--${report.status}`}>{report.status}</span>
                </button>
              ))}
              {rows.length < total && (
                <button
                  type="button"
                  className="btn btn--ghost modpanel-more"
                  onClick={() => void load(status, category, rows.length, true)}
                >
                  {t('mod.loadMore')}
                </button>
              )}
            </>
          )}
        </div>

        {selected && (
          <aside className="modpanel-detail" aria-label={t('mod.details')}>
            <h3>{t('mod.details')}</h3>
            <dl className="modpanel-detail__grid">
              <div>
                <dt>{t('mod.reportedMember')}</dt>
                <dd>
                  {selected.reported_name} @{selected.reported_username}
                </dd>
              </div>
              <div>
                <dt>{t('mod.reportedBy')}</dt>
                <dd>
                  {selected.reporter_name} @{selected.reporter_username}
                </dd>
              </div>
              <div>
                <dt>{t('mod.category')}</dt>
                <dd>
                  {selected.category} / {selected.subcategory}
                </dd>
              </div>
              <div>
                <dt>{t('report.previewLabel')}</dt>
                <dd className="modpanel-detail__excerpt">{selected.message_excerpt}</dd>
              </div>
              {selected.reason && (
                <div>
                  <dt>{t('report.reasonLabel')}</dt>
                  <dd>{selected.reason}</dd>
                </div>
              )}
            </dl>
            <label className="field">
              <span className="field__label">{t('mod.reviewNote')}</span>
              <textarea value={note} maxLength={300} rows={2} onChange={(e) => setNote(e.target.value)} />
            </label>
            <div className="modpanel-detail__actions">
              <button type="button" className="btn btn--danger" disabled={busy} onClick={() => void act('delete')}>
                <i className="fa-solid fa-trash" aria-hidden="true" /> {t('mod.approveDelete')}
              </button>
              <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void act('approve')}>
                {t('mod.approve')}
              </button>
              <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void act('reject')}>
                {t('mod.reject')}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() =>
                  onBan({
                    id: selected.reported_user_id,
                    display_name: selected.reported_name ?? 'â€”',
                    username: selected.reported_username ?? '',
                    avatar_url: selected.reported_avatar ?? null,
                  })
                }
              >
                <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')}
              </button>
            </div>
          </aside>
        )}
      </div>
    </section>
  )
}

function MembersSection({
  isOwner,
  currentUserId,
  currentPlatformRole,
  onBan,
  onNotice,
}: {
  isOwner: boolean
  currentUserId: string | null
  currentPlatformRole: PlatformRole | null
  onBan: (target: BanTarget) => void
  onNotice: (notice: { kind: 'ok' | 'error'; text: string } | null) => void
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<ModerationMember[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(
    async (q: string, offset: number, append: boolean) => {
      try {
        const page = await searchMembersPage(q, PAGE_SIZE, offset)
        setTotal(page.total)
        setRows((current) => (append ? [...current, ...page.rows] : page.rows))
      } catch (cause) {
        onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
      }
    },
    [onNotice, t],
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    void load('', 0, false).finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [load])

  async function handleRole(member: ModerationMember, role: Exclude<PlatformRole, 'owner'>) {
    setBusyId(member.id)
    try {
      await setMemberPlatformRole(member.id, role)
      onNotice({ kind: 'ok', text: t('mod.roleChanged') })
      await load(query, 0, false)
    } catch (cause) {
      onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
    } finally {
      setBusyId(null)
    }
  }

  async function handleUnban(member: ModerationMember) {
    setBusyId(member.id)
    try {
      await unbanMember(member.id)
      onNotice({ kind: 'ok', text: t('mod.unbannedOk') })
      await load(query, 0, false)
    } catch (cause) {
      onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section>
      <form
        className="modpanel-search"
        onSubmit={(event) => {
          event.preventDefault()
          void load(query, 0, false)
        }}
      >
        <label className="field modpanel-search__field">
          <span className="visually-hidden">{t('mod.searchMembers')}</span>
          <input
            value={query}
            placeholder={t('mod.searchMembers')}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button type="submit" className="btn btn--primary">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> {t('common.search')}
        </button>
      </form>

      {loading ? (
        <LoadingRows />
      ) : rows.length === 0 ? (
        <p className="modpanel-empty-inline">{t('mod.noMembers')}</p>
      ) : (
        <div className="modpanel-list">
          {rows.map((member) => {
            const banned = isBanActive(member)
            const isSelf = member.id === currentUserId
            const isOwnerTarget = member.platform_role === 'owner'
            const belowCurrentRank =
              platformRoleRank(member.platform_role) < platformRoleRank(currentPlatformRole)
            return (
              <div key={member.id} className="modpanel-member">
                <Avatar src={member.avatar_url} name={member.display_name} size={40} />
                <span className="modpanel-row__main">
                  <strong>
                    {member.display_name}{' '}
                    <small className="modpanel-role">
                      <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t(roleLabelKey(member.platform_role))}
                    </small>
                  </strong>
                  <small>
                    @{member.username}
                    {member.pending_reports > 0 ? ` Â· ${member.pending_reports}` : ''}
                    {banned ? ` Â· ${member.ban_until ? `${t('mod.banUntil')}: ${formatMessageDateTime(member.ban_until)}` : t('mod.permanent')}` : ''}
                  </small>
                </span>
                {banned && <span className="modpanel-badge modpanel-badge--banned">{t('mod.bannedBadge')}</span>}
                <span className="modpanel-actions">
                  {isOwner && !isOwnerTarget && !isSelf && (
                    <select
                      aria-label={t('mod.setRole')}
                      value={member.platform_role === 'owner' ? 'member' : member.platform_role}
                      disabled={busyId === member.id}
                      onChange={(event) =>
                        void handleRole(member, event.target.value as Exclude<PlatformRole, 'owner'>)
                      }
                    >
                      <option value="member">{t('mod.roleMember')}</option>
                      <option value="moderator">{t('mod.roleModerator')}</option>
                      <option value="admin">{t('mod.roleAdmin')}</option>
                    </select>
                  )}
                  {!isSelf && !isOwnerTarget && belowCurrentRank && !banned && (
                    <button
                      type="button"
                      className="btn btn--danger"
                      disabled={busyId === member.id}
                      onClick={() =>
                        onBan({
                          id: member.id,
                          display_name: member.display_name,
                          username: member.username,
                          avatar_url: member.avatar_url,
                        })
                      }
                    >
                      <i className="fa-solid fa-gavel" aria-hidden="true" /> {t('mod.ban')}
                    </button>
                  )}
                  {banned && !isSelf && (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      disabled={busyId === member.id}
                      onClick={() => void handleUnban(member)}
                    >
                      {t('mod.unban')}
                    </button>
                  )}
                </span>
              </div>
            )
          })}
          {rows.length < total && (
            <button
              type="button"
              className="btn btn--ghost modpanel-more"
              onClick={() => void load(query, rows.length, true)}
            >
              {t('mod.loadMore')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function TeamSection({
  isOwner,
  currentUserId,
  onNotice,
}: {
  isOwner: boolean
  currentUserId: string | null
  onNotice: (notice: { kind: 'ok' | 'error'; text: string } | null) => void
}) {
  const { t } = useI18n()
  const [team, setTeam] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    loadTeam()
      .then((rows) => {
        if (active) setTeam(rows)
      })
      .catch((cause) => {
        if (active) onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleRole(member: TeamMember, role: Exclude<PlatformRole, 'owner'>) {
    setBusyId(member.id)
    try {
      await setMemberPlatformRole(member.id, role)
      setTeam(await loadTeam())
    } catch (cause) {
      onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <LoadingRows />
  if (team.length === 0) return <p className="modpanel-empty-inline">{t('mod.teamEmpty')}</p>

  return (
    <section className="modpanel-list">
      {team.map((member) => (
        <div key={member.id} className="modpanel-member">
          <Avatar src={member.avatar_url} name={member.display_name} size={40} />
          <span className="modpanel-row__main">
            <strong>
              {member.display_name}{' '}
              <small className="modpanel-role">
                <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t(roleLabelKey(member.platform_role))}
              </small>
            </strong>
            <small>@{member.username}</small>
          </span>
          {isOwner && member.platform_role !== 'owner' && member.id !== currentUserId && (
            <select
              aria-label={t('mod.setRole')}
              value={member.platform_role}
              disabled={busyId === member.id}
              onChange={(event) =>
                void handleRole(member, event.target.value as Exclude<PlatformRole, 'owner'>)
              }
            >
              <option value="member">{t('mod.roleMember')}</option>
              <option value="moderator">{t('mod.roleModerator')}</option>
              <option value="admin">{t('mod.roleAdmin')}</option>
            </select>
          )}
        </div>
      ))}
      {!isOwner && <p className="modpanel-empty-inline">{t('mod.ownerOnlyNote')}</p>}
    </section>
  )
}

function LogSection({
  mode,
  onNotice,
}: {
  mode: 'history' | 'audit'
  onNotice: (notice: { kind: 'ok' | 'error'; text: string } | null) => void
}) {
  const { t } = useI18n()
  const [rows, setRows] = useState<ModerationLogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (offset: number, append: boolean) => {
      try {
        if (mode === 'history' && !append) {
          // İlk sayfada eşleşen satır olmayabilir; en fazla 5 sayfa tara.
          let collected: ModerationLogEntry[] = []
          let nextOffset = 0
          let totalCount = 0
          for (let pageIndex = 0; pageIndex < 5; pageIndex += 1) {
            const page = await loadModerationLogPage(50, nextOffset)
            totalCount = page.total
            collected = [...collected, ...page.rows]
            nextOffset += page.rows.length
            if (collected.some((row) => HISTORY_ACTIONS.includes(row.action))) break
            if (page.rows.length === 0 || nextOffset >= totalCount) break
          }
          setTotal(totalCount)
          setRows(collected)
          return
        }
        const page = await loadModerationLogPage(50, offset)
        setTotal(page.total)
        setRows((current) => (append ? [...current, ...page.rows] : page.rows))
      } catch (cause) {
        onNotice({ kind: 'error', text: errorMessage(cause, t('mod.tab')) })
      }
    },
    [mode, onNotice, t],
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    void load(0, false).finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [load])

  const visible =
    mode === 'history'
      ? rows.filter((row) => HISTORY_ACTIONS.includes(row.action))
      : rows

  function actionLabel(action: string): string {
    if (action === 'ban') return t('mod.actionBan')
    if (action === 'unban') return t('mod.actionUnban')
    if (action === 'role_change') return t('mod.actionRole')
    if (action === 'report_approved') return t('mod.actionApproved')
    if (action === 'report_rejected') return t('mod.actionRejected')
    if (action === 'message_deleted') return t('mod.actionDeleted')
    return action
  }

  if (loading) return <LoadingRows />
  if (visible.length === 0) return <p className="modpanel-empty-inline">{t('mod.logEmpty')}</p>

  return (
    <section className="modpanel-list">
      {visible.map((row) => (
        <div key={row.id} className="modpanel-logrow">
          <span className="modpanel-logrow__icon">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
          </span>
          <span className="modpanel-row__main">
            <strong>
              {actionLabel(row.action)}
              {row.target_name ? ` Â· ${row.target_name}` : ''}
            </strong>
            <small>
              {row.actor_name ?? 'â€”'} Â· {formatMessageDateTime(row.created_at)}
              {row.category ? ` Â· ${row.category}` : ''}
            </small>
            {row.note && <span className="modpanel-row__excerpt">{row.note}</span>}
          </span>
        </div>
      ))}
      {rows.length < total && (
        <button
          type="button"
          className="btn btn--ghost modpanel-more"
          onClick={() => void load(rows.length, true)}
        >
          {t('mod.loadMore')}
        </button>
      )}
    </section>
  )
}
