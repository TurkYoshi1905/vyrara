/** Uygulama dilinden Intl locale'ine tek kaynak eşleme. */
export function localeForLanguage(language: string): string {
  switch (language) {
    case 'en':
      return 'en-GB'
    case 'az':
      return 'az-AZ'
    case 'de':
      return 'de-DE'
    case 'ru':
      return 'ru-RU'
    default:
      return 'tr-TR'
  }
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Mesaj zaman damgası: GG.AA.YYYY SS:DD:sn (ör. 01.12.2026 21:36:52).
 */
export function formatMessageDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const day = pad2(date.getDate())
  const month = pad2(date.getMonth() + 1)
  const year = date.getFullYear()
  const hours = pad2(date.getHours())
  const minutes = pad2(date.getMinutes())
  const seconds = pad2(date.getSeconds())
  return `${day}.${month}.${year} ${hours}:${minutes}:${seconds}`
}

/**
 * Gruplanmış mesajların sol boşluğunda hover ile gösterilen kısa saat (SS:DD:sn).
 */
/**
 * Kuruluş tarihi: "Ara 2026" gibi kısa ay + yıl (davet kartları).
 * Dil, `locale` ile seçilir; geçersiz tarihte boş döner.
 */
export function formatCreatedMonth(value: string, locale = 'tr-TR'): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date)
}

export function formatMessageClock(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}
