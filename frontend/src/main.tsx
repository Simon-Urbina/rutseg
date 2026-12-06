import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import './index.css'
import App from './App.tsx'
import { initA11y } from './lib/a11y'
import { initInstallApp } from './lib/installApp'

// Tamaño de letra y animaciones antes del primer render (sin parpadeo)
initA11y()
// App instalable: service worker (solo en producción) y aviso de instalación
initInstallApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics />
    <SpeedInsights />
  </StrictMode>,
)
