// Manrope, variable (weights 200–800, latin and latin-ext subsets loaded on demand).
import '@fontsource-variable/manrope/wght.css'
import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyTokens } from './config/tokens'

applyTokens()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Page views only (Vercel Web Analytics), in the production build only: not rendered in development or tests
        (Vite sets import.meta.env.PROD only for "vite build"). No custom events; the URL holds only the step (#step-2). */}
    {import.meta.env.PROD && <Analytics mode="production" />}
  </StrictMode>,
)
