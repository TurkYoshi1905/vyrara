import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { ANDROID_APK_URL, GITHUB_RELEASE_URL } from '@/version'
import '@/styles/android-download.css'

const FEATURES: Array<{ icon: string; titleKey: TranslationKey; descKey: TranslationKey }> = [
  { icon: 'fa-bell', titleKey: 'android.featPushTitle', descKey: 'android.featPushDesc' },
  { icon: 'fa-microphone-lines', titleKey: 'android.featVoiceTitle', descKey: 'android.featVoiceDesc' },
  { icon: 'fa-palette', titleKey: 'android.featThemeTitle', descKey: 'android.featThemeDesc' },
]

const TECH: Array<{ icon: string; titleKey: TranslationKey; descKey: TranslationKey }> = [
  { icon: 'fa-feather', titleKey: 'android.techLightTitle', descKey: 'android.techLightDesc' },
  { icon: 'fa-shield-halved', titleKey: 'android.techRustTitle', descKey: 'android.techRustDesc' },
  { icon: 'fa-layer-group', titleKey: 'android.techSingleTitle', descKey: 'android.techSingleDesc' },
]

interface AndroidDownloadProps {
  /** Ayarlar içindeyse özellik listesi gizlenir, blok kompakt kalır. */
  compact?: boolean
}

export function AndroidDownload({ compact = false }: AndroidDownloadProps) {
  const { t } = useI18n()
  const Heading = compact ? 'h4' : 'h2'

  return (
    <div className={`android-download${compact ? ' is-compact' : ''}`}>
      <div className="android-download__head">
        <span className="android-download__icon" aria-hidden="true">
          <i className="fa-solid fa-mobile-screen" />
        </span>
        <div className="android-download__intro">
          <Heading className="android-download__title">{t('android.title')}</Heading>
          <p className="android-download__lead">{t('android.lead')}</p>
        </div>
      </div>

      {!compact && (
        <ul className="android-download__features">
          {FEATURES.map((feature) => (
            <li key={feature.titleKey} className="android-download__feature">
              <span className="android-download__feature-icon" aria-hidden="true">
                <i className={`fa-solid ${feature.icon}`} />
              </span>
              <strong>{t(feature.titleKey)}</strong>
              <p>{t(feature.descKey)}</p>
            </li>
          ))}
        </ul>
      )}

      {!compact && (
        <div className="android-download__tech">
          <h3 className="android-download__tech-title">{t('android.techTitle')}</h3>
          <p className="android-download__lead">{t('android.techLead')}</p>
          <ul className="android-download__features">
            {TECH.map((item) => (
              <li key={item.titleKey} className="android-download__feature">
                <span className="android-download__feature-icon" aria-hidden="true">
                  <i className={`fa-solid ${item.icon}`} />
                </span>
                <strong>{t(item.titleKey)}</strong>
                <p>{t(item.descKey)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="android-download__reqs">
        <div className="android-download__req">
          <dt>{t('android.reqSystem')}</dt>
          <dd>{t('android.reqSystemValue')}</dd>
        </div>
        <div className="android-download__req">
          <dt>{t('android.reqSize')}</dt>
          <dd>{t('android.reqSizeValue')}</dd>
        </div>
        <div className="android-download__req">
          <dt>{t('android.reqRam')}</dt>
          <dd>{t('android.reqRamValue')}</dd>
        </div>
        <div className="android-download__req">
          <dt>{t('android.reqPackage')}</dt>
          <dd>{t('android.reqPackageValue')}</dd>
        </div>
      </dl>

      <div className="android-download__actions">
        <a className="btn btn--primary android-download__btn" href={ANDROID_APK_URL} download>
          <i className="fa-solid fa-download" aria-hidden="true" /> {t('android.download')}
        </a>
        <a
          className="btn btn--ghost android-download__btn"
          href={GITHUB_RELEASE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <i className="fa-brands fa-github" aria-hidden="true" /> {t('android.releasePage')}
        </a>
      </div>

      <p className="android-download__note">{t('android.installNote')}</p>
    </div>
  )
}
