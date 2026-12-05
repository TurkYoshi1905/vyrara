import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT_REF = 'ygwhifbmkdrautvvdqvg'
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN?.trim()

if (!TOKEN) {
  console.error('\n❌ SUPABASE_ACCESS_TOKEN tanımlı değil.')
  console.error('1) https://supabase.com/dashboard/account/tokens adresinden yeni bir token oluştur (sbp_... ile başlar).')
  console.error('2) PowerShell\'de şu komutu çalıştır:\n')
  console.error('   $env:SUPABASE_ACCESS_TOKEN="sbp_BURAYA_TOKEN"; node scripts/push-email-templates.mjs\n')
  process.exit(1)
}

const __dirname = dirname(fileURLToPath(import.meta.url))
const templatesDir = resolve(__dirname, '..', 'supabase', 'email-templates')
const readTemplate = (filename) => readFileSync(resolve(templatesDir, filename), 'utf8')

const payload = {
  // 1. Confirm sign up
  mailer_subjects_confirmation: 'Vyrara hesabını doğrula',
  mailer_templates_confirmation_content: readTemplate('01-confirm-signup.html'),

  // 2. Invite user
  mailer_subjects_invite: 'Vyrara’ya davet edildin',
  mailer_templates_invite_content: readTemplate('02-invite-user.html'),

  // 3. Magic link or OTP
  mailer_subjects_magic_link: 'Vyrara giriş bağlantın hazır',
  mailer_templates_magic_link_content: readTemplate('03-magic-link.html'),

  // 4. Change email address
  mailer_subjects_email_change: 'Vyrara yeni e-posta adresini onayla',
  mailer_templates_email_change_content: readTemplate('04-change-email.html'),

  // 5. Reset password
  mailer_subjects_recovery: 'Vyrara şifre sıfırlama bağlantın',
  mailer_templates_recovery_content: readTemplate('05-reset-password.html'),

  // 6. Reauthentication
  mailer_subjects_reauthentication: 'Vyrara güvenlik doğrulama kodun',
  mailer_templates_reauthentication_content: readTemplate('06-reauthentication.html'),

  // 7. Security — Password changed
  mailer_notifications_password_changed_enabled: true,
  mailer_subjects_password_changed_notification: 'Vyrara hesap şifren değiştirildi',
  mailer_templates_password_changed_notification_content: readTemplate('07-security-password-changed.html'),

  // 8. Security — Email address changed
  mailer_notifications_email_changed_enabled: true,
  mailer_subjects_email_changed_notification: 'Vyrara e-posta adresin güncellendi',
  mailer_templates_email_changed_notification_content: readTemplate('08-security-email-changed.html'),

  // 9. Security — Phone number changed
  mailer_notifications_phone_changed_enabled: true,
  mailer_subjects_phone_changed_notification: 'Vyrara telefon numaran güncellendi',
  mailer_templates_phone_changed_notification_content: readTemplate('09-security-phone-changed.html'),

  // 10. Security — Sign-in method linked
  mailer_notifications_identity_linked_enabled: true,
  mailer_subjects_identity_linked_notification: 'Vyrara hesabına yeni giriş yöntemi bağlandı',
  mailer_templates_identity_linked_notification_content: readTemplate('10-security-identity-linked.html'),

  // 11. Security — Sign-in method removed
  mailer_notifications_identity_unlinked_enabled: true,
  mailer_subjects_identity_unlinked_notification: 'Vyrara hesabından bir giriş yöntemi kaldırıldı',
  mailer_templates_identity_unlinked_notification_content: readTemplate('11-security-identity-unlinked.html'),

  // 12. Security — MFA method added
  mailer_notifications_mfa_factor_enrolled_enabled: true,
  mailer_subjects_mfa_factor_enrolled_notification: 'Vyrara hesabına iki adımlı doğrulama (MFA) eklendi',
  mailer_templates_mfa_factor_enrolled_notification_content: readTemplate('12-security-mfa-added.html'),

  // 13. Security — MFA method removed
  mailer_notifications_mfa_factor_unenrolled_enabled: true,
  mailer_subjects_mfa_factor_unenrolled_notification: 'Vyrara hesabından iki adımlı doğrulama (MFA) kaldırıldı',
  mailer_templates_mfa_factor_unenrolled_notification_content: readTemplate('13-security-mfa-removed.html'),
}

console.log(`🚀 ${PROJECT_REF} projesine 13 Vyrara e-posta şablonu gönderiliyor...`)

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(payload),
})

if (!res.ok) {
  const body = await res.text()
  console.error(`❌ Supabase API hatası (${res.status}):\n${body}`)
  process.exit(1)
}

console.log('✅ Tamamdır! 13 HTML şablon, Türkçe konu başlıkları ve 7 güvenlik bildirimi anahtarı Supabase’e tek seferde uygulandı.')
