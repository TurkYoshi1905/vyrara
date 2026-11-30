import { Navigate, Route, Routes } from 'react-router-dom'
import { initPreferences } from '@/lib/preferences'
import { GuestOnly, RequireApproval, RequireSession } from '@/routes/guards'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { WaitingPage } from '@/pages/WaitingPage'
import { AppShell } from '@/pages/AppShell'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { DevPreviewPage } from '@/pages/DevPreviewPage'
import { InvitePage } from '@/pages/InvitePage'
import { DirectMessagesPage } from '@/pages/DirectMessagesPage'

// Tercihler React ağacından önce bir kez uygulanır. useI18n aboneliği ve tema
// effect'i buradan kalktı: visibilitychange sonrası App'in yeniden render olması
// hydrate -> loading -> /waiting zincirini tetiklemesin.
initPreferences()

export function App() {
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
