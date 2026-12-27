import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { DiscoverServerCard } from '@/components/app/DiscoverServerCard'
import { ServerLimitModal } from '@/components/app/ServerLimitModal'
import { dictionaries } from '@/i18n'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { localeForLanguage } from '@/lib/format'
import { getDiscoverServers, joinServer } from '@/lib/social'
import type { DiscoverServer } from '@/lib/social'
import { SERVER_MEMBER_LIMIT, getMyServerCount, invalidateWorkspace } from '@/lib/workspace'
import '@/styles/overlay.css'
import '@/styles/explore.css'

export function ExplorePage() {
  const { user, loading: authLoading } = useAuth()
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const [servers, setServers] = useState<DiscoverServer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [joiningId, setJoiningId] = useState<string | null>(null)
  const [limitOpen, setLimitOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    let active = true
    void getDiscoverServers()
      .then((rows) => {
        if (active) setServers(rows)
      })
      .catch((cause) => {
        if (active) setError(errorMessage(cause, t('explore.loadFailed')))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // t yalnızca dil değişiminde sabit; ilk yükleme yeterli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const filtered = useMemo(() => {
    const locale = localeForLanguage(language)
    const needle = query.trim().toLocaleLowerCase(locale)
    if (!needle) return servers
    return servers.filter(
      (server) =>
        server.name.toLocaleLowerCase(locale).includes(needle) ||
        (server.description ?? '').toLocaleLowerCase(locale).includes(needle),
    )
  }, [servers, query, language])

  async function handleAction(server: DiscoverServer) {
    if (!user || joiningId) return
    if (server.is_member) {
      localStorage.setItem(`vyrara.server.${user.id}`, server.id)
      navigate(`/app?server=${encodeURIComponent(server.id)}`)
      return
    }
    setError(null)
    setJoiningId(server.id)
    try {
      const count = await getMyServerCount(user.id)
      if (count >= SERVER_MEMBER_LIMIT) {
        setLimitOpen(true)
        return
      }
      await joinServer(server.id, user.id)
      invalidateWorkspace(user.id)
      setServers((current) =>
        current.map((item) =>
          item.id === server.id ? { ...item, is_member: true, member_count: item.member_count + 1 } : item,
        ),
      )
      localStorage.setItem(`vyrara.server.${user.id}`, server.id)
      navigate(`/app?server=${encodeURIComponent(server.id)}`)
    } catch (cause) {
      const rawMessage = cause instanceof Error ? cause.message : ''
      if (
        Object.values(dictionaries).some((dict) =>
          rawMessage.includes(dict['libErrors.serverLimitReached']),
        ) ||
        rawMessage.toLowerCase().includes('server limit')
      ) {
        setLimitOpen(true)
        return
      }
      setError(errorMessage(cause, t('explore.joinFailed')))
    } finally {
      setJoiningId(null)
    }
  }

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?next=/explore', { replace: true })
    }
  }, [authLoading, user, navigate])

  if (!user) return null

  return (
    <main className="explore-page">
      <header className="explore-page__topbar">
        <button
          type="button"
          className="explore-page__back"
          onClick={() => navigate('/app')}
          aria-label={t('explore.back')}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          <span>{t('explore.back')}</span>
        </button>
        <span className="explore-page__brand" aria-hidden="true">
          <BrandMark size={26} />
        </span>
      </header>

      <div className="explore-page__container">
        <section className="explore-hero">
          <span className="auth-eyebrow">// {t('explore.eyebrow')}</span>
          <h1>{t('explore.title')}</h1>
          <p>{t('explore.lead')}</p>
          <label className="explore-search">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('explore.searchPlaceholder')}
              aria-label={t('explore.searchPlaceholder')}
            />
          </label>
        </section>

        {error && (
          <div className="settings-notice settings-notice--error explore-page__error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="explore-page__status">{t('explore.loading')}</p>
        ) : filtered.length === 0 ? (
          <div className="explore-empty">
            <i className="fa-solid fa-compass" aria-hidden="true" />
            <h2>{query ? t('explore.noResultsTitle') : t('explore.emptyTitle')}</h2>
            <p>{query ? t('explore.noResultsLead') : t('explore.emptyLead')}</p>
          </div>
        ) : (
          <section className="explore-grid" aria-label={t('explore.title')}>
            {filtered.map((server) => (
              <DiscoverServerCard
                key={server.id}
                server={server}
                actionLabel={server.is_member ? t('explore.goToServer') : t('explore.join')}
                actionIcon={server.is_member ? 'fa-arrow-right' : 'fa-plus'}
                actionDisabled={joiningId === server.id}
                onAction={() => void handleAction(server)}
              />
            ))}
          </section>
        )}
      </div>

      <ServerLimitModal open={limitOpen} onClose={() => setLimitOpen(false)} />
    </main>
  )
}
