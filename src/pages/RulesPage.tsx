import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { markRulesVisited, RULES_VERSION } from '@/lib/rules'
import { FOUNDED_DATE, VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

const RULE_SECTIONS = [
  {
    number: '01',
    title: 'Minimum 13 Yaş Şartı',
    body: 'Vyrara hesabı açmak ve platformu kullanmak için en az 13 yaşında olman gerekir. 13 yaşından küçük kullanıcıların hesapları tespit edildiğinde kapatılır.',
  },
  {
    number: '02',
    title: 'Saygı, Taciz ve Kişisel Veri Koruması',
    body: 'Diğer üyelere yönelik hakaret, tehdit, ısrarlı takip, nefret söylemi ve izinsiz kişisel bilgi paylaşımı (doxxing) yasaktır. Kimsenin özel verisi rızası olmadan paylaşılamaz.',
  },
  {
    number: '03',
    title: 'Spam, Dolandırıcılık ve Zararlı Bağlantılar',
    body: 'Kanalları ve direkt mesajları spam, flood veya otomatik botlarla bozmak; oltalama (phishing) siteleri, zararlı dosya veya dolandırıcılık bağlantıları paylaşmak yasaktır.',
  },
  {
    number: '04',
    title: 'Yasalara ve Telif Haklarına Uygunluk',
    body: 'Platform üzerinden yürürlükteki yasalara aykırı içerik paylaşmak, yasa dışı eylemleri teşvik etmek veya başkalarının telif/fikri mülkiyet haklarını ihlal etmek yasaktır.',
  },
  {
    number: '05',
    title: 'Hesap Güvenliği ve Gerçek Kimlik',
    body: 'Hesabının güvenliği ve şifre gizliliği senin sorumluluğundadır. Başka bir kişiyi, Vyrara ekibini veya bir markayı taklit eden yanıltıcı hesaplar açılamaz.',
  },
  {
    number: '06',
    title: 'Sunucu Yönetimi ve Topluluk Düzeni',
    body: 'Sunucu sahipleri ve yöneticileri kendi sunucuları için ek kurallar belirleyebilir; ancak hiçbir sunucu kuralı Vyrara Platform Kuralları’nın üzerine çıkamaz.',
  },
  {
    number: '07',
    title: 'Yaptırımlar ve Kural Güncellemeleri',
    body: 'Kurallara aykırı davranışlarda mesaj silme, geçici erişim kısıtlaması veya kalıcı hesap kapatma uygulanabilir. Kurallar güncellendiğinde önemli değişiklikler kullanıcılara bildirilir.',
  },
] as const

export function RulesPage() {
  const navigate = useNavigate()

  useEffect(() => {
    markRulesVisited()
  }, [])

  return (
    <main className="rules-page">
      <div className="rules-shell">
        <header className="rules-header">
          <div className="rules-header__brand">
            <BrandMark size={38} />
            <div>
              <span className="auth-eyebrow">// VYRARA · PLATFORM KURALLARI</span>
              <h1>Topluluk Kuralları ve Kullanım İlkeleri</h1>
            </div>
          </div>
          <div className="rules-header__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app'))}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Geri dön
            </button>
          </div>
        </header>

        <p className="rules-lead">
          Vyrara, insanların güvenle konuşabildiği gerçek zamanlı bir topluluk alanıdır. Hesap
          oluşturarak veya platformu kullanarak aşağıdaki kurallara uymayı kabul edersin.
        </p>

        <div className="rules-grid">
          {RULE_SECTIONS.map((item) => (
            <article key={item.number} className="rules-card">
              <span className="rules-card__num">{item.number}</span>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
            </article>
          ))}
        </div>

        <footer className="rules-footer">
          <span>
            Yürürlük sürümü: <strong>{RULES_VERSION}</strong> · {VERSION_LABEL} · Kuruluş:{' '}
            <strong>{FOUNDED_DATE}</strong>
          </span>
          <div className="rules-footer__links">
            <Link to="/changelog">Sürüm geçmişi</Link>
            <Link to="/login">Giriş yap</Link>
            <Link to="/register">Kayıt ol</Link>
            <Link to="/app">Uygulamaya geç</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
