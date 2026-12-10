import { AuthButton } from './lib/auth'
import { useRoute } from './lib/route'
import { ProblemDetail } from './features/problems/ProblemDetail'
import { ProblemList } from './features/problems/ProblemList'
import { SubmitProblem } from './features/problems/SubmitProblem'
import './App.css'

export default function App() {
  const route = useRoute()
  const detail = route.match(/^\/p\/([0-9a-f-]+)$/)
  return (
    <div className="app">
      <header>
        <a href="#/" className="brand">OpenProblem</a>
        <nav>
          <a href="#/new">Post a problem</a>
          <AuthButton />
        </nav>
      </header>
      <main>
        {route === '/new' ? <SubmitProblem /> : detail ? <ProblemDetail id={detail[1]} /> : <ProblemList />}
      </main>
    </div>
  )
}
