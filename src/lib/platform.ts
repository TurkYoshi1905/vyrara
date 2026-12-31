/** Çalışma ortamı tek kaynağı: tarayıcı mı, Tauri (masaüstü/Android) WebView mı? */
export function isTauri(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as { __TAURI_INTERNALS__?: unknown; __TAURI__?: unknown }
  return '__TAURI_INTERNALS__' in w || '__TAURI__' in w
}

export function isAndroidTauri(): boolean {
  if (!isTauri() || typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent)
}
