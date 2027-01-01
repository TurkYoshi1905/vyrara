import {
  getNotificationPermissionAsync,
  requestNotificationPermissionAsync,
} from '@/lib/notifications'

export const PERMISSIONS_DISMISSED_KEY = 'vyrara.permissions.dismissed'
export const PERMISSIONS_SESSION_KEY = 'vyrara.permissions.sessionShown'
export const PERMISSIONS_EXPLAIN_EVENT = 'vyrara:permissions-explain'

const LEGACY_DISMISSED_KEY = 'vyrara.notifPrompt.dismissed'
const LEGACY_SESSION_KEY = 'vyrara.notifPrompt.sessionShown'

export type PermissionKind = 'headphones' | 'microphone' | 'notifications'
export type PermStatus = 'granted' | 'denied' | 'prompt' | 'unsupported' | 'unknown'

function localGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function localSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // yoksay
  }
}

function localRemove(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // yoksay
  }
}

function sessionGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function sessionSet(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // yoksay
  }
}

function sessionRemove(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // yoksay
  }
}

/** Eski bildirim istemi anahtarlarını yeni izin anahtarlarına taşır. */
export function migrateLegacy(): void {
  try {
    if (localGet(LEGACY_DISMISSED_KEY) === 'true') {
      localSet(PERMISSIONS_DISMISSED_KEY, '1')
    }
    if (sessionGet(LEGACY_SESSION_KEY) === 'true') {
      sessionSet(PERMISSIONS_SESSION_KEY, 'true')
    }
    localRemove(LEGACY_DISMISSED_KEY)
    sessionRemove(LEGACY_SESSION_KEY)
  } catch {
    // Taşıma başarısız olsa da uygulama akışı engellenmez.
  }
}

export function shouldShowPermissionsOnboarding(): boolean {
  migrateLegacy()
  const dismissed = localGet(PERMISSIONS_DISMISSED_KEY) === '1'
  return !dismissed && sessionGet(PERMISSIONS_SESSION_KEY) !== 'true'
}

export function dismissForever(): void {
  localSet(PERMISSIONS_DISMISSED_KEY, '1')
}

export function dismissForSession(): void {
  sessionSet(PERMISSIONS_SESSION_KEY, 'true')
}

export function resetPermissionsOnboarding(): void {
  localRemove(PERMISSIONS_DISMISSED_KEY)
  sessionRemove(PERMISSIONS_SESSION_KEY)
}

function mapPermissionState(permissionState: string): PermStatus {
  if (permissionState === 'granted') return 'granted'
  if (permissionState === 'denied') return 'denied'
  if (permissionState === 'prompt') return 'prompt'
  return 'unknown'
}

export async function getPermissionStatus(kind: PermissionKind): Promise<PermStatus> {
  if (kind === 'notifications') {
    const permission = await getNotificationPermissionAsync()
    if (permission === 'unsupported') return 'unsupported'
    if (permission === 'unknown') return 'unknown'
    return mapPermissionState(permission)
  }
  if (kind === 'microphone') {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unknown'
    try {
      const descriptor = { name: 'microphone' } as unknown as PermissionDescriptor
      const result = await navigator.permissions.query(descriptor)
      return mapPermissionState(result.state)
    } catch {
      return 'unknown'
    }
  }
  return 'unknown'
}

export async function requestMicrophoneAccess(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return false
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    for (const track of stream.getTracks()) track.stop()
    return true
  } catch {
    return false
  }
}

export async function requestNotificationAccess(): Promise<boolean> {
  return (await requestNotificationPermissionAsync()) === 'granted'
}

export function requestPermissionsExplanation(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(PERMISSIONS_EXPLAIN_EVENT))
}
