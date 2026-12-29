import { translateCurrent } from '@/lib/preferences'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { PlatformRole } from '@/types/profile'

export type ReportStatus = 'pending' | 'approved' | 'rejected'
export type ReportCategorySlug =
  | 'spam'
  | 'harassment'
  | 'hate'
  | 'violence'
  | 'sexual'
  | 'fraud'

export interface MessageReport {
  id: string
  reporter_id: string
  reported_user_id: string
  server_id: string | null
  channel_id: string | null
  dm_channel_id: string | null
  message_id: string
  message_excerpt: string
  category: string
  subcategory: string
  reason: string | null
  status: ReportStatus
  reviewed_by: string | null
  review_note: string | null
  created_at: string
  reviewed_at: string | null
  reporter_name?: string | null
  reporter_username?: string | null
  reported_name?: string | null
  reported_username?: string | null
  reported_avatar?: string | null
  server_name?: string | null
  channel_name?: string | null
  reviewer_name?: string | null
}

export interface ModerationMember {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  platform_role: PlatformRole
  banned_at: string | null
  ban_until: string | null
  created_at: string
  pending_reports: number
}

export interface TeamMember {
  id: string
  display_name: string
  username: string
  avatar_url: string | null
  platform_role: PlatformRole
  created_at: string
}

export interface ModerationLogEntry {
  id: string
  actor_id: string
  target_id: string | null
  action: string
  category: string | null
  subcategory: string | null
  note: string | null
  created_at: string
  actor_name?: string | null
  target_name?: string | null
}

import type { TranslationKey } from '@/i18n'

export interface ReportCategoryMeta {
  slug: ReportCategorySlug
  labelKey: TranslationKey
  icon: string
  subs: Array<{ slug: string; labelKey: TranslationKey }>
}

export const REPORT_CATEGORIES: ReportCategoryMeta[] = [
  {
    slug: 'spam',
    labelKey: 'report.catSpam',
    icon: 'fa-bullhorn',
    subs: [
      { slug: 'mass', labelKey: 'report.subSpamMass' },
      { slug: 'ads', labelKey: 'report.subSpamAds' },
      { slug: 'bot', labelKey: 'report.subSpamBot' },
    ],
  },
  {
    slug: 'harassment',
    labelKey: 'report.catHarassment',
    icon: 'fa-user-slash',
    subs: [
      { slug: 'insult', labelKey: 'report.subHarassInsult' },
      { slug: 'threat', labelKey: 'report.subHarassThreat' },
      { slug: 'stalking', labelKey: 'report.subHarassStalking' },
    ],
  },
  {
    slug: 'hate',
    labelKey: 'report.catHate',
    icon: 'fa-heart-crack',
    subs: [
      { slug: 'speech', labelKey: 'report.subHateSpeech' },
      { slug: 'discrimination', labelKey: 'report.subHateDiscrimination' },
      { slug: 'extremist', labelKey: 'report.subHateExtremist' },
    ],
  },
  {
    slug: 'violence',
    labelKey: 'report.catViolence',
    icon: 'fa-triangle-exclamation',
    subs: [
      { slug: 'graphic', labelKey: 'report.subViolenceGraphic' },
      { slug: 'self_harm', labelKey: 'report.subViolenceSelfHarm' },
      { slug: 'dangerous', labelKey: 'report.subViolenceDangerous' },
    ],
  },
  {
    slug: 'sexual',
    labelKey: 'report.catSexual',
    icon: 'fa-eye-slash',
    subs: [
      { slug: 'adult', labelKey: 'report.subSexualAdult' },
      { slug: 'sexual_harassment', labelKey: 'report.subSexualHarassment' },
      { slug: 'minors', labelKey: 'report.subSexualMinors' },
    ],
  },
  {
    slug: 'fraud',
    labelKey: 'report.catFraud',
    icon: 'fa-mask',
    subs: [
      { slug: 'phishing', labelKey: 'report.subFraudPhishing' },
      { slug: 'doxxing', labelKey: 'report.subFraudDoxxing' },
      { slug: 'impersonation', labelKey: 'report.subFraudImpersonation' },
    ],
  },
]

export function reportCategoryLabelKey(slug: string | null | undefined): TranslationKey | null {
  const found = REPORT_CATEGORIES.find((item) => item.slug === slug)
  return found ? found.labelKey : null
}

export function reportSubcategoryLabelKey(
  category: string | null | undefined,
  subcategory: string | null | undefined,
): TranslationKey | null {
  const cat = REPORT_CATEGORIES.find((item) => item.slug === category)
  const sub = cat?.subs.find((item) => item.slug === subcategory)
  return sub ? sub.labelKey : null
}

const ROLE_RANK: Record<PlatformRole, number> = {
  member: 0,
  moderator: 1,
  admin: 2,
  owner: 3,
}

export function isModeratorRole(role: PlatformRole | string | null | undefined): boolean {
  return role === 'moderator' || role === 'admin' || role === 'owner'
}

export function platformRoleRank(role: PlatformRole | string | null | undefined): number {
  return ROLE_RANK[role as PlatformRole] ?? 0
}

export const BAN_SNAPSHOT_KEY = 'vyrara.banSnapshot'

export interface BanSnapshot {
  banned_at: string | null
  ban_until: string | null
  ban_reason: string | null
  ban_category: string | null
  ban_subcategory: string | null
}

/** Canlı ban durumunda detaylar oturumdan düşmeden önce saklanır; /banned ekranı buradan okur. */
export function saveBanSnapshot(row: Partial<BanSnapshot>): void {
  try {
    window.sessionStorage.setItem(
      BAN_SNAPSHOT_KEY,
      JSON.stringify({
        banned_at: row.banned_at ?? null,
        ban_until: row.ban_until ?? null,
        ban_reason: row.ban_reason ?? null,
        ban_category: row.ban_category ?? null,
        ban_subcategory: row.ban_subcategory ?? null,
      }),
    )
  } catch {
    // yoksay
  }
}

export function readBanSnapshot(): BanSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(BAN_SNAPSHOT_KEY)
    return raw ? (JSON.parse(raw) as BanSnapshot) : null
  } catch {
    return null
  }
}

/** Süresi dolmuş / kaldırılmış banın eski anlık görüntüsünü temizler. */
export function clearBanSnapshot(): void {
  try {
    window.sessionStorage.removeItem(BAN_SNAPSHOT_KEY)
  } catch {
    // yoksay
  }
}

export function isBanActive(profile: {
  banned_at?: string | null
  ban_until?: string | null
} | null | undefined): boolean {
  if (!profile?.banned_at) return false
  if (!profile.ban_until) return true
  return new Date(profile.ban_until).getTime() > Date.now()
}

export async function submitReport(input: {
  reporterId: string
  reportedUserId: string
  serverId?: string | null
  channelId?: string | null
  dmChannelId?: string | null
  messageId: string
  messageContent: string
  category: ReportCategorySlug
  subcategory: string
  reason: string
}): Promise<void> {
  if (!isSupabaseConfigured) throw new Error(translateCurrent('libErrors.supabaseRequiredGeneric'))
  const { error } = await supabase.from('message_reports').insert({
    reporter_id: input.reporterId,
    reported_user_id: input.reportedUserId,
    server_id: input.serverId ?? null,
    channel_id: input.channelId ?? null,
    dm_channel_id: input.dmChannelId ?? null,
    message_id: input.messageId,
    message_excerpt: input.messageContent.trim().slice(0, 300),
    category: input.category,
    subcategory: input.subcategory,
    reason: input.reason.trim() ? input.reason.trim().slice(0, 500) : null,
  })
  if (error) {
    if (error.code === '23505') throw new Error(translateCurrent('report.alreadyPending'))
    throw error
  }
}

const REPORT_SELECT =
  '*, reporter:profiles!message_reports_reporter_id_fkey(display_name, username), reported:profiles!message_reports_reported_user_id_fkey(display_name, username), server:servers(name), channel:channels(name), reviewer:profiles!message_reports_reviewed_by_fkey(display_name)'

function mapReport(row: Record<string, unknown>): MessageReport {
  const pick = (key: string) => {
    const value = row[key] as { display_name?: string; username?: string; name?: string } | null
    return value ?? null
  }
  const reporter = pick('reporter')
  const reported = pick('reported')
  const server = pick('server')
  const channel = pick('channel')
  const reviewer = pick('reviewer')
  const rest = Object.fromEntries(
    Object.entries(row).filter(
      ([key]) => !['reporter', 'reported', 'server', 'channel', 'reviewer'].includes(key),
    ),
  )
  return {
    ...(rest as unknown as MessageReport),
    reporter_name: reporter?.display_name ?? null,
    reporter_username: reporter?.username ?? null,
    reported_name: reported?.display_name ?? null,
    reported_username: reported?.username ?? null,
    server_name: server?.name ?? null,
    channel_name: channel?.name ?? null,
    reviewer_name: reviewer?.display_name ?? null,
  }
}

export async function loadMyReports(userId: string): Promise<MessageReport[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('message_reports')
    .select(REPORT_SELECT)
    .eq('reporter_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return ((data ?? []) as Array<Record<string, unknown>>).map(mapReport)
}

export async function setReportStatus(
  reportId: string,
  status: 'approved' | 'rejected',
  note: string,
): Promise<void> {
  const { error } = await supabase.rpc('set_report_status', {
    p_report_id: reportId,
    p_status: status,
    p_note: note.trim() || null,
  })
  if (error) throw error
}

export async function moderatorDeleteReportedMessage(reportId: string): Promise<void> {
  const { error } = await supabase.rpc('moderator_delete_reported_message', {
    p_report_id: reportId,
  })
  if (error) throw error
}

export async function banMember(
  targetId: string,
  category: string,
  subcategory: string,
  reason: string,
  days: number | null,
): Promise<void> {
  const { error } = await supabase.rpc('ban_member', {
    p_target: targetId,
    p_category: category,
    p_subcategory: subcategory,
    p_reason: reason.trim(),
    p_days: days,
  })
  if (error) throw error
}

export async function unbanMember(targetId: string): Promise<void> {
  const { error } = await supabase.rpc('unban_member', { p_target: targetId })
  if (error) throw error
}

export async function loadTeam(): Promise<TeamMember[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, username, avatar_url, platform_role, created_at')
    .in('platform_role', ['moderator', 'admin', 'owner'])
    .order('created_at', { ascending: true })
  if (error) throw error
  const rows = (data ?? []) as TeamMember[]
  return rows.sort(
    (a, b) => ROLE_RANK[b.platform_role] - ROLE_RANK[a.platform_role],
  )
}

export async function setMemberPlatformRole(
  targetId: string,
  role: Exclude<PlatformRole, 'owner'>,
): Promise<void> {
  const { error } = await supabase.rpc('set_platform_role', {
    p_target: targetId,
    p_role: role,
  })
  if (error) throw error
}

export interface ModerationOverview {
  pending_reports: number
  reports_24h: number
  bans_24h: number
  actions_24h: number
  total_members: number
  banned_now: number
}

export async function loadModerationOverview(): Promise<ModerationOverview | null> {
  const { data, error } = await supabase.rpc('get_moderation_overview')
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return (row as ModerationOverview | undefined) ?? null
}

export interface ReportQueuePage {
  rows: MessageReport[]
  total: number
}

export async function loadReportQueuePage(
  status: ReportStatus | 'all',
  category: string | null,
  limit = 25,
  offset = 0,
): Promise<ReportQueuePage> {
  const { data, error } = await supabase.rpc('list_message_reports', {
    p_status: status === 'all' ? null : status,
    p_category: category,
    p_limit: limit,
    p_offset: offset,
  })
  if (error) throw error
  const rows = (data ?? []) as Array<MessageReport & { total_count: number }>
  return {
    rows: rows.map((row) => ({
      ...row,
      reporter_name: row.reporter_name ?? null,
      reported_name: row.reported_name ?? null,
    })),
    total: rows[0]?.total_count ?? 0,
  }
}

export interface MemberSearchPage {
  rows: ModerationMember[]
  total: number
}

export async function searchMembersPage(
  query: string,
  limit = 25,
  offset = 0,
): Promise<MemberSearchPage> {
  const { data, error } = await supabase.rpc('search_platform_members_page', {
    p_query: query.trim(),
    p_limit: limit,
    p_offset: offset,
  })
  if (error) throw error
  const rows = (data ?? []) as Array<ModerationMember & { total_count: number }>
  return { rows, total: rows[0]?.total_count ?? 0 }
}

export interface ModerationLogPage {
  rows: ModerationLogEntry[]
  total: number
}

export async function loadModerationLogPage(
  limit = 50,
  offset = 0,
  p_actions?: string[] | null,
): Promise<ModerationLogPage> {
  const { data, error } = await supabase.rpc('list_moderation_log', {
    p_limit: limit,
    p_offset: offset,
    // Sunucu tarafında p_actions desteği yoksa eski imzayla geriye uyumlu kal.
    ...(p_actions ? { p_actions } : {}),
  })
  if (error) throw error
  const rows = (data ?? []) as Array<ModerationLogEntry & { total_count: number }>
  return { rows, total: rows[0]?.total_count ?? 0 }
}

export function subscribeToReports(onChange: () => void): () => void {
  if (!isSupabaseConfigured) return () => undefined
  const channel = supabase
    .channel('vyrara-message-reports')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'message_reports' },
      () => onChange(),
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
