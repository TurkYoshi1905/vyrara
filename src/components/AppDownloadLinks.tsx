import { useI18n } from '@/hooks/useI18n'
import {
  ANDROID_APK_URL,
  GITHUB_RELEASE_URL,
  VERSION_LABEL,
  WINDOWS_X64_URL,
  WINDOWS_X86_URL,
} from '@/version'
import '@/styles/android-download.css'

/** Android + Windows indirme bağlantıları (Ayarlar sekmesi ve /download sayfası ortak). */
export function AppDownloadLinks() {
  const { t } = useI18n()
  const platforms = [
    {
      icon: 'fa-brands fa-android',
      name: t('download.androidName'),
      sub: t('download.androidSub'),
      href: ANDROID_APK_URL,
    },
    {
      icon: 'fa-brands fa-windows',
      name: t('download.windowsX64'),
      sub: t('download.webviewNote'),
      href: WINDOWS_X64_URL,
    },
    {
      icon: 'fa-brands fa-windows',
      name: t('download.windowsX86'),
      sub: t('download.webviewNote'),
      href: WINDOWS_X86_URL,
    },
  ]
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
      <ul className="android-download__platforms">
        {platforms.map((platform) => (
          <li className="android-download__platform" key={platform.href}>
            <span className="android-download__platform-icon" aria-hidden="true">
              <i className={platform.icon} />
            </span>
            <span className="android-download__platform-meta">
              <strong>{platform.name}</strong>
              <small>{platform.sub}</small>
            </span>
            <a
              className="btn btn--ghost android-download__btn android-download__platform-btn"
              href={platform.href}
              download
            >
              <i className="fa-solid fa-download" aria-hidden="true" /> {t('common.download')}
            </a>
          </li>
        ))}
      </ul>
      <div className="android-download__foot">
        <p className="android-download__note">{t('download.shaNote')}</p>
        <a
          className="android-download__release"
          href={GITHUB_RELEASE_URL}
          target="_blank"
          rel="noreferrer"
        >
          {t('download.releasePage')} <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
