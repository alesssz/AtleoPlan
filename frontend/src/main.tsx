import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Before any component renders, so the first render has the texts
import './i18n'
import { App } from './App'
import { listenForInstallPrompt } from './lib/install-app'

listenForInstallPrompt()

const rootElement = document.getElementById('root')!

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
