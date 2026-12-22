import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { applyTheme, watchSystemTheme } from './lib/theme'

applyTheme()
watchSystemTheme()

const root = ReactDOM.createRoot(document.getElementById('root')!)

// The UX playbook's showcase (src/dev/UxPlaybook.tsx) exists only in
// development: in a production build import.meta.env.DEV is false and the
// branch, with its import, is removed.
if (import.meta.env.DEV && window.location.pathname === '/ux-playbook') {
  import('./dev/UxPlaybook').then(({ default: UxPlaybook }) =>
    root.render(
      <React.StrictMode>
        <UxPlaybook />
      </React.StrictMode>,
    ),
  )
} else {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
