import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { calmAnimations } from './components/beat'
import './index.css'

if (import.meta.env.DEV && window.location.search.includes('scan=1')) {
  import('react-scan').then(({ scan }) => scan({ enabled: true })).catch(() => {})
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'load',
    () => {
      import('web-vitals')
        .then(({ onCLS, onINP, onLCP }) => {
          const store = ((window as unknown as Record<string, unknown>).__portfolioVitals ??=
            {}) as Record<string, number>
          onCLS((m) => { store.CLS = m.value })
          onINP((m) => { store.INP = m.value })
          onLCP((m) => { store.LCP = m.value })
        })
        .catch(() => {})
    },
    { once: true },
  )
}

calmAnimations()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
