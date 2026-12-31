/** Sürüm kimliği — arayüzdeki sürüm göstergelerinin kaynağı. */
export const APP_VERSION = '0.2.6'

/** Yayın kanalı. */
export const PHASE = 'release'

/** Yayın tarihi (ISO, YYYY-MM-DD). */
export const RELEASE_DATE = '2026-12-31'

/** Uygulamanın kuruluş tarihi. */
export const FOUNDED_DATE = '28 Kasım 2026'

/** Kısa etiket: örn. "v0.2.1". */
export const VERSION_LABEL = `v${APP_VERSION}` as const

/** GitHub release APK dosyasının doğrudan indirme adresi. */
export const ANDROID_APK_URL = `https://github.com/TurkYoshi1905/vyrara/releases/download/${VERSION_LABEL}/Vyrara-${VERSION_LABEL}.apk`

/** GitHub release sayfası (sürüm notları ve diğer varlıklar). */
export const GITHUB_RELEASE_URL = `https://github.com/TurkYoshi1905/vyrara/releases/tag/${VERSION_LABEL}`
