import type { TranslationKey } from '@/i18n'
import type { MemberStatus } from '@/types/workspace'

export const STATUS_OPTIONS: Array<{ value: MemberStatus; labelKey: TranslationKey; icon: string }> = [
  { value: 'online', labelKey: 'status.online', icon: 'fa-circle' },
  { value: 'idle', labelKey: 'status.idle', icon: 'fa-moon' },
  { value: 'dnd', labelKey: 'status.dnd', icon: 'fa-circle-minus' },
  { value: 'invisible', labelKey: 'status.invisible', icon: 'fa-circle-dot' },
]

export function statusLabel(
  status: MemberStatus,
  t: (key: TranslationKey) => string,
): string {
  const option = STATUS_OPTIONS.find((item) => item.value === status)
  return option ? t(option.labelKey) : t('status.online')
}

export function statusIcon(status: MemberStatus): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.icon ?? 'fa-circle'
}

export interface PresenceSessionLike {
  activity: string
  last_device: string | null
  last_seen_at: string
  expires_at: string
}

export interface EffectivePresence {
  status: MemberStatus
  last_device: 'desktop' | 'mobile' | null
  last_seen_at: string | null
}

/**
 * Hesap düzeyi manuel durum + canlı oturumlar -> görüntülenen durum.
 * Canlı oturum yoksa kullanıcı çevrimdışıdır (invisible grubu), bayat
 * profiles.status asla çevrimiçi sayılmaz.
 */
export function effectivePresence(
  manualStatus: MemberStatus,
  sessions: PresenceSessionLike[],
  nowMs: number = Date.now(),
): EffectivePresence {
  const live = sessions
    .filter((session) => new Date(session.expires_at).getTime() > nowMs)
    .sort((a, b) => b.last_seen_at.localeCompare(a.last_seen_at))
  const latest = live[0] ?? null
  const lastDevice =
    latest?.last_device === 'mobile' || latest?.last_device === 'desktop'
      ? latest.last_device
      : null

  if (manualStatus === 'invisible' || live.length === 0) {
    return { status: 'invisible', last_device: lastDevice, last_seen_at: latest?.last_seen_at ?? null }
  }
  if (manualStatus === 'dnd') {
    return { status: 'dnd', last_device: lastDevice, last_seen_at: latest!.last_seen_at }
  }
  if (manualStatus === 'idle' || live.every((session) => session.activity === 'idle')) {
    return { status: 'idle', last_device: lastDevice, last_seen_at: latest!.last_seen_at }
  }
  return { status: 'online', last_device: lastDevice, last_seen_at: latest!.last_seen_at }
}
