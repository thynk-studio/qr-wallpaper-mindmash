// Manrope, variable (weights 200–800, latin and latin-ext subsets loaded on demand).
import '@fontsource-variable/manrope/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyTokens } from './config/tokens'

applyTokens()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
