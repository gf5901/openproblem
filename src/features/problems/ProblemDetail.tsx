import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Problem } from '../../lib/types'
import { Findings } from '../findings/Findings'
import { FundingPanel } from '../funding/FundingPanel'

export function ProblemDetail({ id }: { id: string }) {
  const [p, setP] = useState<Problem | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    supabase.from('problems').select('*').eq('id', id).single()
      .then(({ data, error }) => (error ? setError(error.message) : setP(data as Problem)))
  }, [id])

  if (error) return <p className="error">Couldn't load this problem: {error}</p>
  if (!p) return <p className="muted">Loading…</p>
  return (
    <article>
      <h1>{p.title}</h1>
      <p className="muted">Status: {p.status}</p>
      {p.description && <p>{p.description}</p>}
      <h3>Done when</h3>
      <ul className="criteria">{p.criteria.map((c) => <li key={c}>{c}</li>)}</ul>
      <FundingPanel problemId={id} />
      <Findings problemId={id} />
    </article>
  )
}
