import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { AvatarUpload } from '@/components/ui/AvatarUpload'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'
import { errorMessage } from '@/lib/error-message'
import { STATUS_OPTIONS } from '@/lib/status'
import { supabase } from '@/lib/supabase'
import { APP_VERSION, PHASE, RELEASE_DATE, VERSION_LABEL } from '@/version'
import type { MemberStatus } from '@/types/workspace'

type TabKey = 'account' | 'profile' | 'appearance' | 'security' | 'about'

const TABS: Array<{ key: TabKey; labelKey: TranslationKey; icon: string }> = [
  { key: 'account', labelKey: 'settings.account', icon: 'fa-user' },
  { key: 'profile', labelKey: 'settings.profile', icon: 'fa-id-card' },
  { key: 'appearance', labelKey: 'settings.appearance', icon: 'fa-palette' },
  { key: 'security', labelKey: 'settings.security', icon: 'fa-shield-halved' },
  { key: 'about', labelKey: 'settings.about', icon: 'fa-circle-info' },
]

interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { profile, user, configured, refreshProfile, signOut } = useAuth()
  const { t, language, setLanguage } = useI18n()
  const [tab, setTab] = useState<TabKey>('account')
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [status, setStatus] = useState<MemberStatus>(profile?.status ?? 'online')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() =>
    localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable',
  )
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem('vyrara.reduceMotion') === 'true',
  )
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('vyrara.theme') === 'light' ? 'light' : 'dark',
  )
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url ?? '')

  // Form state'i yalnızca modal açıldığında doldurulur; profil her güncellendiğinde
  // sıfırlanmaz (Realtime güncellemeleri formu bozmasın).
  useEffect(() => {
    if (!open) return
    setNotice(null)
    setDensity(localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable')
    setReduceMotion(localStorage.getItem('vyrara.reduceMotion') === 'true')
    setTheme(localStorage.getItem('vyrara.theme') === 'light' ? 'light' : 'dark')
  }, [open])

  const profileId = profile?.id
  useEffect(() => {
    if (!open) return
    setDisplayName(profile?.display_name ?? '')
    setStatus(profile?.status ?? 'online')
    setAvatarUrl(profile?.avatar_url ?? '')
    setBannerUrl(profile?.banner_url ?? '')
    // Yalnızca kimlik değişiminde doldur; Realtime alan güncellemeleri formu bozmasın.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profileId])

  useEffect(() => {
    document.documentElement.dataset.density = density
    document.documentElement.dataset.reduceMotion = String(reduceMotion)
    document.documentElement.dataset.theme = theme
  }, [density, reduceMotion, theme])

  // Yalnızca modal gerçekten açıldığında yaz; kapalıyken varsayılanları bastırma.
  useEffect(() => {
    if (!open) return
    localStorage.setItem('vyrara.density', density)
    localStorage.setItem('vyrara.reduceMotion', String(reduceMotion))
    localStorage.setItem('vyrara.theme', theme)
  }, [open, density, reduceMotion, theme])

  async function handleSaveProfile() {
    const clean = displayName.trim()
    if (clean.length < 2 || clean.length > 40) {
      setNotice({ kind: 'error', text: 'Görünen ad 2-40 karakter olmalı.' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      if (configured && user) {
        const { error } = await supabase
          .from('profiles')
          .update({
            display_name: clean,
            status,
            avatar_url: avatarUrl.trim() || null,
            banner_url: bannerUrl.trim() || null,
          })
          .eq('id', user.id)
        if (error) throw error
        await refreshProfile()
      }
      setNotice({
        kind: 'ok',
        text: configured ? 'Profil kaydedildi.' : 'Önizlemede yerel olarak değiştirildi.',
      })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Profil kaydedilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  async function handleImageUpload(field: 'avatar_url' | 'banner_url', url: string) {
    if (!user) return
    setNotice(null)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [field]: url })
        .eq('id', user.id)
      if (error) throw error
      if (field === 'avatar_url') setAvatarUrl(url)
      else setBannerUrl(url)
      await refreshProfile()
      setNotice({ kind: 'ok', text: t('settings.saved') })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('errors.generic')) })
    }
  }

  async function handlePasswordReset() {
    if (!user?.email) return
    setBusy(true)
    setNotice(null)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email)
      if (error) throw error
      setNotice({ kind: 'ok', text: `Sıfırlama bağlantısı ${user.email} adresine gitti.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Bağlantı gönderilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  async function handleGlobalSignOut() {
    setBusy(true)
    try {
      await supabase.auth.signOut({ scope: 'global' })
    } finally {
      setBusy(false)
      onClose()
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="settings-title" className="settings-modal">
      <header className="settings-header">
        <div>
          <span className="auth-eyebrow">// AYARLAR</span>
          <h2 id="settings-title">{t('settings.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Ayarlar bölümleri">
          {TABS.map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setNotice(null)
              }}
              aria-current={tab === item.key ? 'true' : undefined}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{t(item.labelKey)}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {notice && (
            <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
              <i
                className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
                aria-hidden="true"
              />
              <span>{notice.text}</span>
            </div>
          )}

          {tab === 'account' && (
            <section className="settings-section">
              <h3>Hesap bilgileri</h3>
              <p className="settings-lead">Oturumunu ve kimliğini buradan yönet.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>E-posta</span>
                  <strong>{user?.email ?? '—'}</strong>
                </div>
                <div className="settings-row">
                  <span>Kullanıcı adı</span>
                  <strong>@{profile?.username ?? '—'}</strong>
                </div>
                <div className="settings-row">
                  <span>Sürüm</span>
                  <strong>{VERSION_LABEL}</strong>
                </div>
              </div>
              <button
                className="btn btn--ghost settings-action"
                type="button"
                onClick={() => void handlePasswordReset()}
                disabled={busy || !configured}
              >
                <i className="fa-solid fa-envelope" aria-hidden="true" />
                {t('settings.passwordReset')}
              </button>
            </section>
          )}

          {tab === 'profile' && (
            <section className="settings-section">
              <h3>{t('settings.profile')}</h3>
              <p className="settings-lead">{t('profile.subtitle')}</p>
              <AvatarUpload
                userId={user?.id ?? null}
                value={avatarUrl}
                prefix="avatar"
                label={t('settings.avatar')}
                onUploaded={(url) => void handleImageUpload('avatar_url', url)}
              />
              <AvatarUpload
                userId={user?.id ?? null}
                value={bannerUrl}
                prefix="banner"
                label={t('settings.banner')}
                onUploaded={(url) => void handleImageUpload('banner_url', url)}
              />
              <label className="field">
                <span className="field__label">Görünen ad</span>
                <span className="field__control">
                  <i className="fa-regular fa-user" aria-hidden="true" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={40}
                  />
                </span>
              </label>
              <div className="field">
                <span className="field__label">Durum</span>
                <div className="settings-status-grid">
                  {STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      className={`settings-status ${status === option.value ? 'is-active' : ''}`}
                      type="button"
                      onClick={() => setStatus(option.value)}
                    >
                      <i
                        className={`fa-solid ${option.icon} status-${option.value}`}
                        aria-hidden="true"
                      />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                className="btn btn--primary settings-action"
                type="button"
                onClick={() => void handleSaveProfile()}
                disabled={busy}
              >
                {busy ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                    Kaydediliyor
                  </>
                ) : (
                  <>
                    {t('settings.save')} <i className="fa-solid fa-check" aria-hidden="true" />
                  </>
                )}
              </button>
            </section>
          )}

          {tab === 'appearance' && (
            <section className="settings-section">
              <h3>Görünüm</h3>
              <p className="settings-lead">Arayüz senin ritmine uysun.</p>

              <div className="field">
                <span className="field__label">{t('settings.theme')}</span>
                <div className="settings-theme-grid">
                  <button
                    className={`settings-theme-card ${theme === 'dark' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setTheme('dark')}
                  >
                    <i className="fa-solid fa-moon" aria-hidden="true" />
                    <span>{t('settings.darkTheme')}</span>
                  </button>
                  <button
                    className={`settings-theme-card ${theme === 'light' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setTheme('light')}
                  >
                    <i className="fa-solid fa-sun" aria-hidden="true" />
                    <span>{t('settings.lightTheme')}</span>
                  </button>
                </div>
              </div>

              <div className="field">
                <span className="field__label">{t('settings.language')}</span>
                <div className="settings-language-grid">
                  <button
                    className={language === 'tr' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setLanguage('tr')}
                  >
                    <span className="settings-flag" aria-hidden="true">
                      🇹🇷
                    </span>
                    {t('settings.turkish')}
                  </button>
                  <button
                    className={language === 'en' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setLanguage('en')}
                  >
                    <span className="settings-flag" aria-hidden="true">
                      🇬🇧
                    </span>
                    {t('settings.english')}
                  </button>
                </div>
              </div>

              <div className="settings-choice">
                <span>
                  <strong>{t('settings.density')}</strong>
                  <small>Satır aralığı ve panel boşlukları</small>
                </span>
                <div className="settings-segment">
                  <button
                    className={density === 'comfortable' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setDensity('comfortable')}
                  >
                    Rahat
                  </button>
                  <button
                    className={density === 'compact' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setDensity('compact')}
                  >
                    Sıkı
                  </button>
                </div>
              </div>
              <div className="settings-choice">
                <span>
                  <strong>{t('settings.reduceMotion')}</strong>
                  <small>Nabız ve geçiş animasyonlarını durdur</small>
                </span>
                <button
                  className={`settings-toggle ${reduceMotion ? 'is-on' : ''}`}
                  type="button"
                  role="switch"
                  aria-checked={reduceMotion}
                  aria-label={t('settings.reduceMotion')}
                  onClick={() => setReduceMotion((value) => !value)}
                >
                  <span />
                </button>
              </div>
              <p className="settings-footnote">Tercihler bu tarayıcıda saklanır.</p>
            </section>
          )}

          {tab === 'security' && (
            <section className="settings-section">
              <h3>Güvenlik</h3>
              <p className="settings-lead">Oturumları kontrol altında tut.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>Oturum durumu</span>
                  <strong className="status-online">Aktif</strong>
                </div>
                <div className="settings-row">
                  <span>Koruma</span>
                  <strong>Row Level Security</strong>
                </div>
              </div>
              <button
                className="btn btn--ghost settings-action"
                type="button"
                onClick={() => void handleGlobalSignOut()}
                disabled={busy || !configured}
              >
                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                {t('settings.signOutAll')}
              </button>
              <button
                className="btn btn--quiet settings-action"
                type="button"
                onClick={() => void signOut()}
              >
                Bu cihazdan çık
              </button>
            </section>
          )}

          {tab === 'about' && (
            <section className="settings-section">
              <h3>Vyrara</h3>
              <p className="settings-lead">Where the energy gathers.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>Sürüm</span>
                  <strong>{APP_VERSION}</strong>
                </div>
                <div className="settings-row">
                  <span>Kanal</span>
                  <strong>{PHASE}</strong>
                </div>
                <div className="settings-row">
                  <span>Yayın tarihi</span>
                  <strong>{RELEASE_DATE}</strong>
                </div>
              </div>
              <p className="settings-footnote">Vyrara Labs · AGPL-3.0</p>
            </section>
          )}
        </div>
      </div>
    </Overlay>
  )
}
