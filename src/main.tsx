import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Port Meridian UI fonts (Google Fonts, SIL OFL — see ASSET_CREDITS.md)
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import './index.css'
import App from './App'
import { RT } from './state/runtime'
import { Input } from './systems/input'

// headless-test hooks (read-only in practice; used by automated visual checks)
;(window as unknown as Record<string, unknown>).__RT = RT
;(window as unknown as Record<string, unknown>).__Input = Input

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
