import { useI18n } from '@/hooks/useI18n'
import { ANDROID_APK_URL, VERSION_LABEL, WINDOWS_X64_URL, WINDOWS_X86_URL } from '@/version'
import '@/styles/android-download.css'

/** Android + Windows indirme bağlantıları (Ayarlar sekmesi ve /download sayfası ortak). */
export function AppDownloadLinks() {
  const { t } = useI18n()
  return (
    <div className="android-download is-compact">
      <dl className="android-download__reqs">
        <div className="android-download__req">
          <dt>{t('download.version')}</dt>
          <dd>{VERSION_LABEL}</dd>
        </div>
        <div className="android-download__req">
          <dt>{t('download.reqSystem')}</dt>
          <dd>{t('download.reqSystemValue')}</dd>
        </div>
      </dl>
      <div className="android-download__actions">
        <a className="btn btn--primary android-download__btn" href={ANDROID_APK_URL} download>
          <i className="fa-solid fa-download" aria-hidden="true" /> {t('android.download')}
        </a>
        <a className="btn btn--ghost android-download__btn" href={WINDOWS_X64_URL} download>
          <i className="fa-solid fa-download" aria-hidden="true" /> {t('download.windowsX64')}
        </a>
        <a className="btn btn--ghost android-download__btn" href={WINDOWS_X86_URL} download>
          <i className="fa-solid fa-download" aria-hidden="true" /> {t('download.windowsX86')}
        </a>
      </div>
      <p className="android-download__note">{t('download.note')}</p>
    </div>
  )
}
