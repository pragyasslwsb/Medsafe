import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LANGUAGE_STORAGE_KEY, LanguageProvider, translate } from './i18n.js'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('MedSafe runtime error:', error, info)
  }

  render() {
    if (this.state.error) {
      let language = 'en-IN'
      try {
        language = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) || language
      } catch {
        // The error screen remains usable when browser storage is unavailable.
      }
      return (
        <div style={{ padding: '24px', fontFamily: 'monospace', color: '#991b1b', background: '#fef2f2', minHeight: '100vh' }}>
          <h2>{translate('Runtime Error Caught', language)}</h2>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.error?.stack || this.state.error)}</pre>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </StrictMode>,
)