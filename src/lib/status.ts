import type { MemberStatus } from '@/types/workspace'

export const STATUS_OPTIONS: Array<{ value: MemberStatus; label: string; icon: string }> = [
  { value: 'online', label: 'Çevrimiçi', icon: 'fa-circle' },
  { value: 'idle', label: 'Boşta', icon: 'fa-circle-half-stroke' },
  { value: 'dnd', label: 'Rahatsız etme', icon: 'fa-circle-minus' },
  { value: 'invisible', label: 'Görünmez', icon: 'fa-circle' },
]

export function statusLabel(status: MemberStatus): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.label ?? 'Çevrimiçi'
}

export function statusIcon(status: MemberStatus): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.icon ?? 'fa-circle'
}
