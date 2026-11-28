import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { VERSION_LABEL } from '@/version'
import '@/styles/shell.css'

const SERVERS = [
  { label: 'V', name: 'Vyrara Merkez', active: true },
  { label: '⚡', name: 'Nabız', active: false },
  { label: 'K', name: 'Kod Atölyesi', active: false },
]

const CHANNELS = ['genel', 'duyurular', 'sohbet', 'tanışma']

export function AppShell() {
  const { profile, signOut } = useAuth()

  return (
    <div className="shell">
      <nav className="shell__rail" aria-label="Sunucular">
        <button className="rail__brand" type="button" title="Vyrara">
          <BrandMark size={28} />
        </button>
        <span className="rail__divider" />
        {SERVERS.map((server) => (
          <button
            key={server.name}
            className={`rail__server ${server.active ? 'is-active' : ''}`}
            type="button"
            title={server.name}
          >
            {server.label}
          </button>
        ))}
        <button className="rail__add" type="button" title="Sunucu ekle" aria-label="Sunucu ekle">
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </nav>

      <aside className="shell__channels">
        <header className="channels__head">
          <span>Vyrara Merkez</span>
          <i className="fa-solid fa-chevron-down" aria-hidden="true" />
        </header>

        <div className="channels__list">
          <p className="channels__category">METİN KANALLARI</p>
          {CHANNELS.map((channel, index) => (
            <button
              key={channel}
              className={`channels__item ${index === 0 ? 'is-active' : ''}`}
              type="button"
            >
              <i className="fa-solid fa-hashtag" aria-hidden="true" />
              <span>{channel}</span>
            </button>
          ))}

          <p className="channels__category channels__category--spaced">SES KANALLARI</p>
          <button className="channels__item" type="button">
            <i className="fa-solid fa-volume-high" aria-hidden="true" />
            <span>Genel Ses</span>
          </button>
        </div>

        <footer className="channels__user">
          <span className="channels__avatar">
            {(profile?.display_name ?? 'V').slice(0, 1).toUpperCase()}
          </span>
          <span className="channels__identity">
            <strong>{profile?.display_name ?? 'Misafir'}</strong>
            <small>@{profile?.username ?? 'vyrara'}</small>
          </span>
          <button
            className="channels__logout"
            type="button"
            title="Çıkış yap"
            aria-label="Çıkış yap"
            onClick={() => void signOut()}
          >
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
          </button>
        </footer>
      </aside>

      <section className="shell__chat">
        <header className="chat__head">
          <i className="fa-solid fa-hashtag" aria-hidden="true" />
          <strong>genel</strong>
          <span className="chat__head-divider" />
          <span className="chat__head-note">Kanallar Faz 2'de açılıyor</span>
          <span className="chat__beta">{VERSION_LABEL.toUpperCase()}</span>
        </header>

        <div className="chat__body">
          <div className="chat__empty">
            <div className="chat__empty-mark">
              <BrandMark size={64} />
            </div>
            <h2>Burada konuşmalar başlayacak.</h2>
            <p>Şimdilik nabız atıyor. İlk mesaj için biraz bekle.</p>
          </div>
        </div>

        <div className="chat__composer">
          <button className="chat__attach" type="button" title="Dosya ekle" aria-label="Dosya ekle">
            <i className="fa-solid fa-circle-plus" aria-hidden="true" />
          </button>
          <input type="text" placeholder="Mesaj yaz..." aria-label="Mesaj" disabled />
          <button className="chat__send" type="button" title="Gönder" aria-label="Gönder" disabled>
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  )
}
