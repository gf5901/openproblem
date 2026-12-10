import { useEffect, useState } from 'react'
import { ToastProvider } from './components'
import { AuthButton, SignInProvider } from './features/auth/SignIn'
import { Showcase } from './features/dev/Showcase'
import { useRoute } from './lib/route'
import { ProblemDetail } from './features/problems/ProblemDetail'
import { ProblemList } from './features/problems/ProblemList'
import { SubmitProblem } from './features/problems/SubmitProblem'
import './App.css'

type Theme = 'dark' | 'light'

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem('openproblem-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage access errors
  }
  return 'dark'
}

export default function App() {
  const route = useRoute()
  const detail = route.match(/^\/p\/([0-9a-f-]+)$/)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0b14' : '#fbf8f4')
    try {
      localStorage.setItem('openproblem-theme', theme)
    } catch {
      // Ignore storage access errors
    }
  }, [theme])

  return (
    <ToastProvider>
      <SignInProvider>
        <div className="app-shell">
          <header className="site-header">
            <div className="site-header-inner">
              <a href="#/" className="brand">
                <span className="brand-beacon" aria-hidden="true" />
                OpenProblem
              </a>
              <nav className="site-nav" aria-label="Primary">
                <a href="#/new" className="nav-link" aria-current={route === '/new' ? 'page' : undefined}>
                  Post a problem
                </a>
                <AuthButton />
                <button
                  type="button"
                  className="theme-toggle"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Coastal Daylight' : 'Vice Twilight'}
                >
                  {theme === 'dark' ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  )}
                </button>
              </nav>
            </div>
          </header>
          <main className="app-main">
            {import.meta.env.DEV && route === '/ui' ? (
              <Showcase />
            ) : route === '/new' ? (
              <SubmitProblem />
            ) : detail ? (
              <ProblemDetail id={detail[1]} />
            ) : (
              <ProblemList />
            )}
          </main>
        </div>
      </SignInProvider>
    </ToastProvider>
  )
}
