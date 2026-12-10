import { useEffect, useState } from 'react'
import { LogoMark, ToastProvider } from './components'
import { AuthButton, SignInProvider } from './features/auth/SignIn'
import { Showcase } from './features/dev/Showcase'
import { Privacy } from './features/legal/Privacy'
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
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#140e24' : '#f7f5fb')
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
                <LogoMark size={20} className="brand-mark" />
                <span>OpenProblem</span>
              </a>
              <nav className="site-nav" aria-label="Primary">
                <a href="#/new" className="nav-link" aria-current={route === '/new' ? 'page' : undefined}>
                  Post a problem
                </a>
                <button
                  type="button"
                  className="theme-toggle"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? 'Day' : 'Dusk'}
                </button>
                <AuthButton />
              </nav>
            </div>
          </header>
          <main className="app-main">
            {import.meta.env.DEV && route === '/ui' ? (
              <Showcase />
            ) : route === '/new' ? (
              <SubmitProblem />
            ) : route === '/privacy' ? (
              <Privacy />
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
