import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { RouteSeo } from '@/components/RouteSeo'
import { Snowfall } from '@/components/Snowfall'
import { AUTH_ROUTES } from '@/lib/auth-flow'
import { initPreferences } from '@/lib/preferences'
import { GuestOnly, RequireVerified } from '@/routes/guards'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'
import { AuthCallbackPage } from '@/pages/AuthCallbackPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { AppShell } from '@/pages/AppShell'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { DevPreviewPage } from '@/pages/DevPreviewPage'
import { InvitePage } from '@/pages/InvitePage'
import { DirectMessagesPage } from '@/pages/DirectMessagesPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { BannedAccountPage } from '@/pages/BannedAccountPage'
import { RulesPage } from '@/pages/RulesPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { ChangelogPage } from '@/pages/ChangelogPage'
import { DownloadPage } from '@/pages/DownloadPage'

const ModPanelPage = lazy(() =>
  import('@/pages/ModPanelPage').then((module) => ({ default: module.ModPanelPage })),
)

// Tercihler React ağacından önce bir kez uygulanır.
initPreferences()

export function App() {
  const navigate = useNavigate()

  // Odaktaki SW push'u sessizce düşürmez: derin bağlantıya yönlendirir.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const handler = (event: MessageEvent<{ type?: string; url?: string }>) => {
      if (event.data?.type !== 'vyrara:navigate' || !event.data.url) return
      try {
        const target = new URL(event.data.url, window.location.origin)
        if (target.origin !== window.location.origin) return
        void navigate(`${target.pathname}${target.search}${target.hash}`)
      } catch {
        // Geçersiz URL yoksayılır.
      }
    }
    navigator.serviceWorker.addEventListener('message', handler)
    return () => navigator.serviceWorker.removeEventListener('message', handler)
  }, [navigate])

  return (
    <>
      <RouteSeo />
      <Snowfall />
      <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<GuestOnly />}>
        <Route path={AUTH_ROUTES.login} element={<LoginPage />} />
        <Route path={AUTH_ROUTES.register} element={<RegisterPage />} />
        <Route path={AUTH_ROUTES.forgot} element={<ForgotPasswordPage />} />
      </Route>

      <Route path={AUTH_ROUTES.verify} element={<VerifyEmailPage />} />
      <Route path={AUTH_ROUTES.callback} element={<AuthCallbackPage />} />
      <Route path={AUTH_ROUTES.reset} element={<ResetPasswordPage />} />

      <Route element={<RequireVerified />}>
        <Route path={AUTH_ROUTES.app} element={<AppShell />} />
        <Route path={`${AUTH_ROUTES.app}/*`} element={<AppShell />} />
        <Route path="/dm" element={<DirectMessagesPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route
          path="/modpanel"
          element={
            <Suspense fallback={null}>
              <ModPanelPage />
            </Suspense>
          }
        />
      </Route>

      <Route path={AUTH_ROUTES.banned} element={<BannedAccountPage />} />
      <Route path="/invite/:code" element={<InvitePage />} />
      <Route path="/rules" element={<RulesPage />} />
      <Route path="/privacy-policy" element={<PrivacyPage />} />
      <Route path="/gizlilik" element={<PrivacyPage />} />
      <Route path="/changelog" element={<ChangelogPage />} />
      <Route path="/download" element={<DownloadPage />} />

      {import.meta.env.DEV && <Route path="/__preview" element={<DevPreviewPage />} />}

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
