import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import '@/styles/waiting.css'

export function NotFoundPage() {
  return (
    <main className="waiting-layout">
      <div className="waiting-card waiting-card--small">
        <div className="waiting-card__mark">
          <BrandMark size={52} />
        </div>
        <span className="auth-eyebrow">// 404 · SİNYAL YOK</span>
        <h1>Burası boş bir kanal.</h1>
        <p className="waiting-card__lead">Aradığın sayfa yok. Nabız başka tarafta atıyor.</p>
        <div className="waiting-actions">
          <Link className="btn btn--primary" to="/app">
            Ana ekrana dön <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  )
}
