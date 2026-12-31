import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from '@/App'
import { AuthProvider } from '@/context/AuthProvider'
import '@/styles/tokens.css'
import '@/styles/global.css'

// Web Push için service worker kaydı (varsa). Tauri WebView'da olmayabilir; sessizce geç.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}

const container = document.getElementById('root')
if (!container) throw new Error('#root bulunamadı.')

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
