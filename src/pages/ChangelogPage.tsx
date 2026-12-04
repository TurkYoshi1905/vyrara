import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { UPDATE_NOTES } from '@/updates'
import { FOUNDED_DATE, VERSION_LABEL } from '@/version'
import '@/styles/changelog.css'

type ChannelFilter = 'all' | 'release' | 'beta'

export function ChangelogPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [channel, setChannel] = useState<ChannelFilter>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return UPDATE_NOTES.filter((entry) => {
      if (channel !== 'all' && entry.phase !== channel) return false
      if (!q) return true
      if (entry.version.toLowerCase().includes(q)) return true
      if (`v${entry.version}`.toLowerCase().includes(q)) return true
      if (entry.title.toLowerCase().includes(q)) return true
      if (entry.date.toLowerCase().includes(q)) return true
      return entry.notes.some((note) => note.toLowerCase().includes(q))
    })
  }, [query, channel])

  const releaseCount = useMemo(
    () => UPDATE_NOTES.filter((entry) => entry.phase === 'release').length,
    [],
  )
  const betaCount = UPDATE_NOTES.length - releaseCount

  return (
    <main className="changelog-page">
      <div className="changelog-shell">
        <header className="changelog-header">
          <div className="changelog-header__brand">
            <BrandMark size={40} />
            <div>
              <span className="auth-eyebrow">// VYRARA · SÜRÜM GEÇMİŞİ</span>
              <h1>Sürüm Notları</h1>
            </div>
          </div>
          <div className="changelog-header__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app'))}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Geri dön
            </button>
          </div>
        </header>

        <section className="changelog-intro">
          <p>
            Vyrara’nın ilk gününden bugüne kadar yayınlanan tüm sürümlerini, yeni özelliklerini ve
            hata düzeltmelerini buradan inceleyebilirsin.
          </p>
          <div className="changelog-meta">
            <span>
              <i className="fa-solid fa-tag" aria-hidden="true" /> Güncel:{' '}
              <strong>{VERSION_LABEL}</strong>
            </span>
            <span>
              <i className="fa-regular fa-calendar" aria-hidden="true" /> Kuruluş:{' '}
              <strong>{FOUNDED_DATE}</strong>
            </span>
            <span>
              <i className="fa-solid fa-layer-group" aria-hidden="true" /> Toplam:{' '}
              <strong>{UPDATE_NOTES.length} sürüm</strong>
            </span>
          </div>
        </section>

        <section className="changelog-toolbar" aria-label="Sürüm filtreleme">
          <div className="changelog-search">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Sürüm, özellik veya değişiklik ara... (örn. 0.1.2, GIF, rol)"
              aria-label="Sürüm notlarında ara"
            />
            {query && (
              <button
                type="button"
                className="changelog-search__clear"
                aria-label="Aramayı temizle"
                onClick={() => setQuery('')}
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="changelog-filters" role="tablist" aria-label="Sürüm kanalı">
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'all'}
              className={`changelog-filter ${channel === 'all' ? 'is-active' : ''}`}
              onClick={() => setChannel('all')}
            >
              Tümü <small>{UPDATE_NOTES.length}</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'release'}
              className={`changelog-filter ${channel === 'release' ? 'is-active' : ''}`}
              onClick={() => setChannel('release')}
            >
              Kararlı <small>{releaseCount}</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'beta'}
              className={`changelog-filter ${channel === 'beta' ? 'is-active' : ''}`}
              onClick={() => setChannel('beta')}
            >
              Beta <small>{betaCount}</small>
            </button>
          </div>
        </section>

        <div className="changelog-summary">
          <span>
            {filtered.length === UPDATE_NOTES.length
              ? `Tüm sürümler listeleniyor (${filtered.length})`
              : `${filtered.length} / ${UPDATE_NOTES.length} sürüm eşleşti`}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="changelog-empty">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <h2>Eşleşen sürüm bulunamadı</h2>
            <p>Farklı bir anahtar kelime dene veya kanal filtresini sıfırla.</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setQuery('')
                setChannel('all')
              }}
            >
              Filtreyi temizle
            </button>
          </div>
        ) : (
          <div className="changelog-list">
            {filtered.map((entry) => {
              const isLatest = entry.version === UPDATE_NOTES[0]?.version
              return (
                <article key={entry.version} className="changelog-card">
                  <div className="changelog-card__rail">
                    <span className="changelog-card__version">v{entry.version}</span>
                    <span className={`changelog-card__phase is-${entry.phase}`}>
                      {entry.phase === 'release' ? 'Kararlı' : 'Beta'}
                    </span>
                    {isLatest && <span className="changelog-card__latest">Güncel</span>}
                    <time className="changelog-card__date">{entry.date}</time>
                  </div>
                  <div className="changelog-card__body">
                    <h2>{entry.title}</h2>
                    <ul>
                      {entry.notes.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <footer className="changelog-footer">
          <span>
            Vyrara · <strong>{VERSION_LABEL}</strong> · Kuruluş: <strong>{FOUNDED_DATE}</strong>
          </span>
          <div className="changelog-footer__links">
            <Link to="/">Ana sayfa</Link>
            <Link to="/rules">Platform Kuralları</Link>
            <Link to="/app">Uygulamaya geç</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
