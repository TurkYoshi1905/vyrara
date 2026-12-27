import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import { UPDATE_NOTES } from '@/updates'
import { VERSION_LABEL } from '@/version'
import '@/styles/changelog.css'

type ChannelFilter = 'all' | 'release' | 'beta'

export function ChangelogPage() {
  const { t, language } = useI18n()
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
      if (entry.titleEn?.toLowerCase().includes(q)) return true
      if (entry.date.toLowerCase().includes(q)) return true
      if (entry.notes.some((note) => note.toLowerCase().includes(q))) return true
      return entry.notesEn?.some((note) => note.toLowerCase().includes(q)) ?? false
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
              <span className="auth-eyebrow">// {t('changelog.eyebrow')}</span>
              <h1>{t('changelog.title')}</h1>
            </div>
          </div>
          <div className="changelog-header__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app'))}
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('common.back')}
            </button>
          </div>
        </header>

        <section className="changelog-intro">
          <p>{t('changelog.intro')}</p>
          <div className="changelog-meta">
            <span>
              <i className="fa-solid fa-tag" aria-hidden="true" /> {t('changelog.current')}:{' '}
              <strong>{VERSION_LABEL}</strong>
            </span>
            <span>
              <i className="fa-regular fa-calendar" aria-hidden="true" /> {t('common.founded')}:{' '}
              <strong>{t('common.foundedDate')}</strong>
            </span>
            <span>
              <i className="fa-solid fa-layer-group" aria-hidden="true" /> {t('changelog.total')}:{' '}
              <strong>{t('changelog.totalVersions').replace('{n}', String(UPDATE_NOTES.length))}</strong>
            </span>
          </div>
        </section>

        <section className="changelog-toolbar" aria-label={t('changelog.toolbarAria')}>
          <div className="changelog-search">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('changelog.searchPlaceholder')}
              aria-label={t('changelog.searchAria')}
            />
            {query && (
              <button
                type="button"
                className="changelog-search__clear"
                aria-label={t('common.clearSearch')}
                onClick={() => setQuery('')}
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="changelog-filters" role="tablist" aria-label={t('changelog.filtersAria')}>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'all'}
              className={`changelog-filter ${channel === 'all' ? 'is-active' : ''}`}
              onClick={() => setChannel('all')}
            >
              {t('changelog.tabAll')} <small>{UPDATE_NOTES.length}</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'release'}
              className={`changelog-filter ${channel === 'release' ? 'is-active' : ''}`}
              onClick={() => setChannel('release')}
            >
              {t('changelog.tabRelease')} <small>{releaseCount}</small>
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
              ? t('changelog.summaryAll').replace('{n}', String(filtered.length))
              : t('changelog.summaryFiltered')
                  .replace('{a}', String(filtered.length))
                  .replace('{b}', String(UPDATE_NOTES.length))}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="changelog-empty">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <h2>{t('changelog.emptyTitle')}</h2>
            <p>{t('changelog.emptyLead')}</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setQuery('')
                setChannel('all')
              }}
            >
              {t('changelog.clearFilters')}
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
                      {entry.phase === 'release' ? t('changelog.tabRelease') : t('changelog.tabBeta')}
                    </span>
                    {isLatest && <span className="changelog-card__latest">{t('changelog.current')}</span>}
                    <time className="changelog-card__date">{entry.date}</time>
                  </div>
                  <div className="changelog-card__body">
                    <h2>{language === 'en' && entry.titleEn ? entry.titleEn : entry.title}</h2>
                    <ul>
                      {(language === 'en' && entry.notesEn ? entry.notesEn : entry.notes).map((line) => (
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
            Vyrara · <strong>{VERSION_LABEL}</strong> · {t('common.founded')}:{' '}
            <strong>{t('common.foundedDate')}</strong>
          </span>
          <div className="changelog-footer__links">
            <Link to="/">{t('common.home')}</Link>
            <Link to="/rules">{t('common.platformRules')}</Link>
            <Link to="/app">{t('common.goToApp')}</Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
