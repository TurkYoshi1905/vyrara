import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { GuestOnly, RequireApproval, RequireSession } from '@/routes/guards'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { WaitingPage } from '@/pages/WaitingPage'
import { AppShell } from '@/pages/AppShell'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { DevPreviewPage } from '@/pages/DevPreviewPage'
import { InvitePage } from '@/pages/InvitePage'
import { DirectMessagesPage } from '@/pages/DirectMessagesPage'
import { useI18n } from '@/hooks/useI18n'

export function App() {
  // Dil ve tema tercihleri her rotada uygulanır; yalnızca Ayarlar'a bağlı değil.
  useI18n()
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = localStorage.getItem('vyrara.theme') ?? 'dark'
    root.dataset.density = localStorage.getItem('vyrara.density') ?? 'comfortable'
    root.dataset.reduceMotion = String(localStorage.getItem('vyrara.reduceMotion') === 'true')
  }, [])

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app" replace />} />

      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireSession />}>
        <Route path="/waiting" element={<WaitingPage />} />
      </Route>

      <Route element={<RequireApproval />}>
        <Route path="/app" element={<AppShell />} />
        <Route path="/app/*" element={<AppShell />} />
        <Route path="/dm" element={<DirectMessagesPage />} />
      </Route>

      <Route path="/invite/:code" element={<InvitePage />} />

      {import.meta.env.DEV && <Route path="/__preview" element={<DevPreviewPage />} />}

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
