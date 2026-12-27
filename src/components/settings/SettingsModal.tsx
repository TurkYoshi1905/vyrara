import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Overlay } from '@/components/ui/Overlay'
import { AvatarUpload } from '@/components/ui/AvatarUpload'
import { Twemoji } from '@/components/ui/Twemoji'
import { DeleteAccountModal } from '@/components/app/DeleteAccountModal'
import { AudioDeviceControls } from '@/components/settings/AudioDeviceControls'
import { ProfileModal } from '@/components/app/ProfileModal'
import { useAuth } from '@/context/auth-context'
import { detectDeviceKind } from '@/hooks/useAutoPresence'
import { useI18n } from '@/hooks/useI18n'
import {
  applyFontScale,
  playSoftNotificationChime,
  readFontScale,
  readSoundEnabled,
  readTimeFormat,
  writeSoundEnabled,
  writeTimeFormat,
} from '@/lib/preferences'
import type { FontScale, TimeFormat } from '@/lib/preferences'
import type { TranslationKey } from '@/i18n'
import {
  addAndSwitchAccount,
  loadSavedAccounts,
  removeSavedAccount,
  switchToSavedAccount,
} from '@/lib/account-switcher'
import type { SavedAccount } from '@/lib/account-switcher'
import { errorMessage } from '@/lib/error-message'
import {
  getDesktopNotificationPermission,
  requestDesktopNotificationPermission,
} from '@/lib/notifications'
import { STATUS_OPTIONS, statusLabel } from '@/lib/status'
import { supabase } from '@/lib/supabase'
import { UPDATE_NOTES } from '@/updates'
import { APP_VERSION, FOUNDED_DATE, PHASE, RELEASE_DATE, VERSION_LABEL } from '@/version'
import type { MemberStatus } from '@/types/workspace'

type TabKey = 'account' | 'profile' | 'voice' | 'appearance' | 'language' | 'security' | 'about'

const TABS: Array<{ key: TabKey; labelKey: TranslationKey; icon: string }> = [
  { key: 'account', labelKey: 'settings.account', icon: 'fa-user' },
  { key: 'profile', labelKey: 'settings.profile', icon: 'fa-id-card' },
  { key: 'voice', labelKey: 'settings.voice', icon: 'fa-microphone-lines' },
  { key: 'appearance', labelKey: 'settings.appearance', icon: 'fa-palette' },
  { key: 'language', labelKey: 'settings.language', icon: 'fa-language' },
  { key: 'security', labelKey: 'settings.security', icon: 'fa-shield-halved' },
  { key: 'about', labelKey: 'settings.about', icon: 'fa-circle-info' },
]

interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const navigate = useNavigate()
  const { profile, user, configured, refreshProfile, signOut } = useAuth()
  const { t, language, setLanguage } = useI18n()
  const [tab, setTab] = useState<TabKey>('account')
  const [mobileDetail, setMobileDetail] = useState(false)
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [status, setStatus] = useState<MemberStatus>(profile?.status ?? 'online')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [resetCooldown, setResetCooldown] = useState(0)
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() =>
    localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable',
  )
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem('vyrara.reduceMotion') === 'true',
  )
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('vyrara.theme') === 'light' ? 'light' : 'dark',
  )
  const [fontScale, setFontScale] = useState<FontScale>(() => readFontScale())
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => readSoundEnabled())
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(() => readTimeFormat())
  const currentDevice = detectDeviceKind()
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([])
  const [addAccountOpen, setAddAccountOpen] = useState(false)
  const [addEmail, setAddEmail] = useState('')
  const [addPassword, setAddPassword] = useState('')
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)
  const [notifPermission, setNotifPermission] = useState(() => getDesktopNotificationPermission())

  // Form state'i yalnızca modal açıldığında doldurulur; profil her güncellendiğinde
  // sıfırlanmaz (Realtime güncellemeleri formu bozmasın).
  useEffect(() => {
    if (!open) return
    setNotice(null)
    setMobileDetail(false)
    setAddAccountOpen(false)
    setSavedAccounts(loadSavedAccounts())
    setDensity(localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable')
    setReduceMotion(localStorage.getItem('vyrara.reduceMotion') === 'true')
    setTheme(localStorage.getItem('vyrara.theme') === 'light' ? 'light' : 'dark')
  }, [open])

  const profileId = profile?.id
  useEffect(() => {
    if (!open) return
    setDisplayName(profile?.display_name ?? '')
    setBio(profile?.bio ?? '')
    setStatus(profile?.status ?? 'online')
    setAvatarUrl(profile?.avatar_url ?? '')
    setBannerUrl(profile?.banner_url ?? '')
    setSavedAccounts(loadSavedAccounts())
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
            bio: bio.trim() || null,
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
    if (!user?.email || resetCooldown > 0) return
    setBusy(true)
    setNotice(null)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      setResetCooldown(60)
      setNotice({
        kind: 'ok',
        text: `Şifre sıfırlama bağlantısı ${user.email} adresine gönderildi. Gelen kutunu (ve gereksiz klasörünü) kontrol et.`,
      })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Bağlantı gönderilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (resetCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResetCooldown((sec) => (sec <= 1 ? 0 : sec - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resetCooldown])

  async function handleGlobalSignOut() {
    setBusy(true)
    try {
      await supabase.auth.signOut({ scope: 'global' })
    } finally {
      setBusy(false)
      onClose()
    }
  }

  async function handleSwitchAccount(account: SavedAccount) {
    if (account.id === user?.id || busy) return
    setBusy(true)
    setNotice(null)
    try {
      await switchToSavedAccount(account)
      setSavedAccounts(loadSavedAccounts())
      setNotice({ kind: 'ok', text: `@${account.username} hesabına geçildi.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Hesap değiştirilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  async function handleAddAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!addEmail.trim() || !addPassword || busy) return
    setBusy(true)
    setNotice(null)
    try {
      await addAndSwitchAccount(addEmail, addPassword)
      setAddEmail('')
      setAddPassword('')
      setAddAccountOpen(false)
      setSavedAccounts(loadSavedAccounts())
      setNotice({ kind: 'ok', text: 'Yeni hesap eklendi ve oturum açıldı.' })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Hesap eklenemedi.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Overlay open={open} onClose={onClose} labelledBy="settings-title" className={`settings-modal settings-modal--wide ${mobileDetail ? 'is-mobile-detail' : 'is-mobile-list'}`}>
      <header className="settings-header">
        <button
          type="button"
          className="modal-close settings-mobile-back"
          aria-label="Kategorilere dön"
          onClick={() => setMobileDetail(false)}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
        </button>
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
          <span className="settings-tabs__group">KULLANICI</span>
          {TABS.slice(0, 3).map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setMobileDetail(true)
                setNotice(null)
              }}
              aria-current={tab === item.key ? 'true' : undefined}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{t(item.labelKey)}</span>
              <i className="fa-solid fa-chevron-right settings-tabs__chevron" aria-hidden="true" />
            </button>
          ))}
          <span className="settings-tabs__group">UYGULAMA</span>
          {TABS.slice(3).map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setMobileDetail(true)
                setNotice(null)
              }}
              aria-current={tab === item.key ? 'true' : undefined}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{t(item.labelKey)}</span>
              <i className="fa-solid fa-chevron-right settings-tabs__chevron" aria-hidden="true" />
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
              <p className="settings-lead">Oturumunu, kimliğini ve kayıtlı hesaplarını buradan yönet.</p>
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
              <div className="settings-account-actions">
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => void handlePasswordReset()}
                  disabled={busy || !configured || resetCooldown > 0}
                >
                  <i className="fa-solid fa-envelope" aria-hidden="true" />
                  {resetCooldown > 0
                    ? `Tekrar gönder (${resetCooldown} sn)`
                    : t('settings.passwordReset')}
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => setEditProfileModalOpen(true)}
                >
                  <i className="fa-solid fa-user-pen" aria-hidden="true" />
                  Profili düzenle
                </button>
              </div>

              <div className="account-switcher">
                <div className="account-switcher__head">
                  <div>
                    <h4>Hızlı hesap değiştirme</h4>
                    <p className="settings-footnote">
                      Birden fazla Vyrara hesabı ekleyip tek tıkla geçiş yapabilirsin.
                    </p>
                  </div>
                  <button
                    className="btn btn--primary account-switcher__add-btn"
                    type="button"
                    disabled={busy}
                    onClick={() => setAddAccountOpen((value) => !value)}
                  >
                    <i className="fa-solid fa-user-plus" aria-hidden="true" /> Hesap ekle
                  </button>
                </div>

                {addAccountOpen && (
                  <form className="account-switcher__form" onSubmit={(e) => void handleAddAccount(e)}>
                    <label className="field">
                      <span className="field__label">E-posta</span>
                      <span className="field__control">
                        <i className="fa-regular fa-envelope" aria-hidden="true" />
                        <input
                          type="email"
                          value={addEmail}
                          onChange={(e) => setAddEmail(e.target.value)}
                          placeholder="diger@ornek.com"
                          required
                        />
                      </span>
                    </label>
                    <label className="field">
                      <span className="field__label">Şifre</span>
                      <span className="field__control">
                        <i className="fa-solid fa-lock" aria-hidden="true" />
                        <input
                          type="password"
                          value={addPassword}
                          onChange={(e) => setAddPassword(e.target.value)}
                          placeholder="Hesap şifresi"
                          required
                        />
                      </span>
                    </label>
                    <div className="account-switcher__form-actions">
                      <button
                        className="btn btn--ghost"
                        type="button"
                        onClick={() => setAddAccountOpen(false)}
                      >
                        İptal
                      </button>
                      <button className="btn btn--primary" type="submit" disabled={busy}>
                        <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Ekle ve geçiş yap
                      </button>
                    </div>
                  </form>
                )}

                <div className="account-switcher__list">
                  {savedAccounts.map((account) => {
                    const isCurrent = account.id === user?.id
                    return (
                      <div
                        key={account.id}
                        className={`account-switcher__item ${isCurrent ? 'is-current' : ''}`}
                      >
                        <Avatar
                          src={account.avatar_url}
                          name={account.display_name}
                          size={34}
                        />
                        <div className="account-switcher__meta">
                          <strong>{account.display_name}</strong>
                          <small>
                            @{account.username} · {account.email}
                          </small>
                        </div>
                        {isCurrent ? (
                          <span className="account-switcher__badge">Aktif</span>
                        ) : (
                          <div className="account-switcher__item-actions">
                            <button
                              className="btn btn--ghost account-switcher__switch"
                              type="button"
                              disabled={busy}
                              onClick={() => void handleSwitchAccount(account)}
                            >
                              <i className="fa-solid fa-repeat" aria-hidden="true" /> Geçiş yap
                            </button>
                            <button
                              className="icon-button icon-button--danger"
                              type="button"
                              title="Listeden kaldır"
                              aria-label="Listeden kaldır"
                              disabled={busy}
                              onClick={() => setSavedAccounts(removeSavedAccount(account.id))}
                            >
                              <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {tab === 'profile' && (
            <section className="settings-section">
              <div className="settings-profile-head">
                <div>
                  <h3>{t('settings.profile')}</h3>
                  <p className="settings-lead">{t('profile.subtitle')}</p>
                </div>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => setEditProfileModalOpen(true)}
                >
                  <i className="fa-solid fa-up-right-from-square" aria-hidden="true" /> Profili düzenle
                </button>
              </div>

              <div className="settings-profile-grid">
                <aside className="profile-preview" aria-label="Profil önizlemesi">
                  <div
                    className="profile-preview__banner"
                    style={
                      bannerUrl.trim() ? { backgroundImage: `url(${bannerUrl.trim()})` } : undefined
                    }
                  >
                    <span className="profile-preview__pulse" aria-hidden="true" />
                  </div>
                  <div className="profile-preview__identity">
                    <Avatar
                      className={`profile-preview__avatar status-${status}`}
                      src={avatarUrl.trim() || null}
                      name={displayName.trim() || profile?.display_name || 'V'}
                      status={status}
                      size={64}
                    />
                    <h3>{displayName.trim() || 'Görünen ad'}</h3>
                    <span className="profile-preview__handle">
                      @{profile?.username ?? 'kullanici'}
                    </span>
                    <span className={`profile-preview__status status-${status}`}>
                      <i className="fa-solid fa-circle" aria-hidden="true" /> {statusLabel(status)}
                    </span>
                  </div>
                  <p className="profile-preview__bio">
                    {bio.trim() || 'Kendini anlatan birkaç kelime burada görünecek.'}
                  </p>
                  <span className="profile-preview__foot">Vyrara · {VERSION_LABEL}</span>
                </aside>

                <div className="settings-profile-fields">
                  <div className="profile-upload-row">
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
                  </div>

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

                  <label className="field">
                    <span className="field__label">Kullanıcı adı</span>
                    <span className="field__control field__control--prefix">
                      <span className="field__prefix">@</span>
                      <input value={profile?.username ?? ''} readOnly aria-readonly="true" />
                    </span>
                    <span className="field__hint">Kullanıcı adı benzersizdir, değiştirilemez.</span>
                  </label>

                  <label className="field">
                    <span className="field__label">
                      Hakkımda <span className="field__counter">{bio.length}/160</span>
                    </span>
                    <textarea
                      className="profile-textarea"
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      maxLength={160}
                      placeholder="Ne yapıyorsun, nelere heyecanlısın?"
                      rows={3}
                    />
                  </label>

                  <label className="field">
                    <span className="field__label">Avatar bağlantısı</span>
                    <span className="field__control">
                      <i className="fa-regular fa-image" aria-hidden="true" />
                      <input
                        value={avatarUrl}
                        onChange={(event) => setAvatarUrl(event.target.value)}
                        placeholder="https://..."
                      />
                    </span>
                  </label>

                  <label className="field">
                    <span className="field__label">Banner bağlantısı</span>
                    <span className="field__control">
                      <i className="fa-solid fa-panorama" aria-hidden="true" />
                      <input
                        value={bannerUrl}
                        onChange={(event) => setBannerUrl(event.target.value)}
                        placeholder="https://..."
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
                </div>
              </div>
            </section>
          )}

          {tab === 'voice' && (
            <section className="settings-section">
              <h3>{t('settings.voice')}</h3>
              <p className="settings-lead">{t('audio.settingsLead')}</p>
              <AudioDeviceControls userId={user?.id ?? null} />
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
                  <strong>Yazı boyutu</strong>
                  <small>Sohbet ve arayüz metin ölçeği</small>
                </span>
                <div className="settings-segment">
                  <button
                    className={fontScale === 'sm' ? 'is-active' : ''}
                    type="button"
                    onClick={() => {
                      setFontScale('sm')
                      applyFontScale('sm')
                    }}
                  >
                    Küçük
                  </button>
                  <button
                    className={fontScale === 'md' ? 'is-active' : ''}
                    type="button"
                    onClick={() => {
                      setFontScale('md')
                      applyFontScale('md')
                    }}
                  >
                    Normal
                  </button>
                  <button
                    className={fontScale === 'lg' ? 'is-active' : ''}
                    type="button"
                    onClick={() => {
                      setFontScale('lg')
                      applyFontScale('lg')
                    }}
                  >
                    Büyük
                  </button>
                </div>
              </div>

              <div className="settings-choice">
                <span>
                  <strong>Saat biçimi</strong>
                  <small>Mesaj zaman damgaları</small>
                </span>
                <div className="settings-segment">
                  <button
                    className={timeFormat === '24h' ? 'is-active' : ''}
                    type="button"
                    onClick={() => {
                      setTimeFormat('24h')
                      writeTimeFormat('24h')
                    }}
                  >
                    24 saat
                  </button>
                  <button
                    className={timeFormat === '12h' ? 'is-active' : ''}
                    type="button"
                    onClick={() => {
                      setTimeFormat('12h')
                      writeTimeFormat('12h')
                    }}
                  >
                    12 saat
                  </button>
                </div>
              </div>

              <div className="settings-choice">
                <span>
                  <strong>Bildirim sesi</strong>
                  <small>Yeni etiket ve mesajlarda yumuşak uyarı sesi</small>
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn--quiet"
                    onClick={() => playSoftNotificationChime()}
                    disabled={!soundEnabled}
                    title="Bildirim sesini test et"
                  >
                    <i className="fa-solid fa-volume-high" aria-hidden="true" />
                  </button>
                  <button
                    className={`settings-toggle ${soundEnabled ? 'is-on' : ''}`}
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    aria-label="Bildirim sesi"
                    onClick={() => {
                      const next = !soundEnabled
                      setSoundEnabled(next)
                      writeSoundEnabled(next)
                      if (next) playSoftNotificationChime()
                    }}
                  >
                    <span />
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

          {tab === 'language' && (
            <section className="settings-section">
              <h3>{t('settings.language')}</h3>
              <p className="settings-lead">Uygulamanın dilini seç.</p>

              <div className="field">
                <span className="field__label">{t('settings.language')}</span>
                <div className="settings-language-grid">
                  <button
                    className={language === 'tr' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setLanguage('tr')}
                  >
                    <span className="settings-flag" aria-hidden="true">
                      <Twemoji emoji="🇹🇷" size={18} />
                    </span>
                    {t('settings.turkish')}
                  </button>
                  <button
                    className={language === 'en' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setLanguage('en')}
                  >
                    <span className="settings-flag" aria-hidden="true">
                      <Twemoji emoji="🇬🇧" size={18} />
                    </span>
                    {t('settings.english')}
                  </button>
                </div>
              </div>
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
                <div className="settings-row">
                  <span>Aktif cihaz</span>
                  <strong>
                    <i
                      className={`fa-solid ${currentDevice === 'mobile' ? 'fa-mobile-screen' : 'fa-desktop'}`}
                      aria-hidden="true"
                    />{' '}
                    {currentDevice === 'mobile' ? 'Mobil tarayıcı' : 'Masaüstü tarayıcı'}
                  </strong>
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

              <div className="settings-danger-zone">
                <h4>Masaüstü Bildirimleri</h4>
                <p className="settings-footnote">
                  @etiketlendiğinde Chrome / tarayıcı masaüstü bildirimi al. Mevcut durum:{' '}
                  <strong>
                    {notifPermission === 'granted'
                      ? 'Açık'
                      : notifPermission === 'denied'
                        ? 'Engelli (Tarayıcı ayarlarından aç)'
                        : notifPermission === 'unsupported'
                          ? 'Desteklenmiyor'
                          : 'İzin bekleniyor'}
                  </strong>
                </p>
                {notifPermission === 'default' && (
                  <button
                    className="btn btn--ghost"
                    type="button"
                    onClick={() =>
                      void requestDesktopNotificationPermission().then(setNotifPermission)
                    }
                  >
                    <i className="fa-solid fa-bell" aria-hidden="true" /> Masaüstü bildirimlerine izin ver
                  </button>
                )}
              </div>

              <div className="settings-danger-zone">
                <h4>Tehlikeli Bölge — Hesabı Sil</h4>
                <p className="settings-footnote">
                  Hesabını, profilini, mesajlarını ve sahip olduğun sunucuları kalıcı olarak kaldırır.
                </p>
                <button
                  className="btn btn--danger"
                  type="button"
                  onClick={() => setDeleteAccountOpen(true)}
                >
                  <i className="fa-solid fa-trash-can" aria-hidden="true" /> Hesabı kalıcı sil
                </button>
              </div>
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
                <div className="settings-row">
                  <span>Kuruluş tarihi</span>
                  <strong>{FOUNDED_DATE}</strong>
                </div>
              </div>

              <div className="settings-changelog">
                <div className="settings-changelog__top">
                  <h4>Sürüm Notları</h4>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      onClose()
                      navigate('/changelog')
                    }}
                  >
                    <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" /> Bütün Sürüm
                    Geçmişine Git
                  </button>
                </div>
                <div className="settings-changelog__list">
                  {UPDATE_NOTES.slice(0, 3).map((entry) => (
                    <article key={entry.version} className="settings-changelog__card">
                      <div className="settings-changelog__head">
                        <strong>v{entry.version}</strong>
                        <span>{entry.title}</span>
                        <time>{entry.date}</time>
                      </div>
                      <ul>
                        {entry.notes.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
              <div className="settings-shortcuts">
                <h4>Klavye Kısayolları</h4>
                <div className="settings-shortcuts__grid">
                  <div>
                    <kbd>@kullanici</kbd>
                    <span>Üye etiketle</span>
                  </div>
                  <div>
                    <kbd>:emoji</kbd>
                    <span>Hızlı emoji önerisi</span>
                  </div>
                  <div>
                    <kbd>+ / - / 0</kbd>
                    <span>Lightbox yakınlaştır / sıfırla</span>
                  </div>
                  <div>
                    <kbd>Esc</kbd>
                    <span>Açık pencereyi kapat</span>
                  </div>
                </div>
              </div>

              <p className="settings-footnote">Vyrara · {VERSION_LABEL}</p>
            </section>
          )}
        </div>
      </div>
      </Overlay>
      <ProfileModal
        open={editProfileModalOpen}
        onClose={() => setEditProfileModalOpen(false)}
        onBack={() => setEditProfileModalOpen(false)}
      />
      <DeleteAccountModal
        open={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
      />
    </>
  )
}
