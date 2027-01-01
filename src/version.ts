/** Sürüm kimliği — arayüzdeki sürüm göstergelerinin kaynağı. */
export const APP_VERSION = '0.2.7'

/** Yayın kanalı. */
export const PHASE = 'release'

/** Yayın tarihi (ISO, YYYY-MM-DD). */
export const RELEASE_DATE = '2027-01-01'

/** Uygulamanın kuruluş tarihi. */
export const FOUNDED_DATE = '28 Kasım 2026'

/** Kısa etiket: örn. "v0.2.1". */
export const VERSION_LABEL = `v${APP_VERSION}` as const

/** GitHub release APK dosyasının doğrudan indirme adresi. */
export const ANDROID_APK_URL = `https://github.com/TurkYoshi1905/vyrara/releases/download/${VERSION_LABEL}/Vyrara-${VERSION_LABEL}.apk`

/** GitHub release Windows x64 kurulum dosyasının doğrudan indirme adresi. */
export const WINDOWS_X64_URL = `https://github.com/TurkYoshi1905/vyrara/releases/download/${VERSION_LABEL}/Vyrara-${VERSION_LABEL}-windows-x64-setup.exe`

/** GitHub release Windows x86 kurulum dosyasının doğrudan indirme adresi. */
export const WINDOWS_X86_URL = `https://github.com/TurkYoshi1905/vyrara/releases/download/${VERSION_LABEL}/Vyrara-${VERSION_LABEL}-windows-x86-setup.exe`

/** GitHub release sayfası (sürüm notları ve diğer varlıklar). */
export const GITHUB_RELEASE_URL = `https://github.com/TurkYoshi1905/vyrara/releases/tag/${VERSION_LABEL}`
