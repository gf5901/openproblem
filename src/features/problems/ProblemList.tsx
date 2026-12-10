import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { dollars, type Problem } from '../../lib/types'

type Row = Problem & { raised: number; backers: number }

export function ProblemList() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      const [p, t] = await Promise.all([
        supabase.from('problems').select('*').order('created_at', { ascending: false }),
        supabase.from('problem_totals').select('*'),
      ])
      if (p.error || t.error) return setError((p.error ?? t.error)!.message)
      const totals = new Map(t.data.map((x) => [x.problem_id, x]))
      setRows(
        (p.data as Problem[]).map((x) => ({
          ...x,
          raised: Number(totals.get(x.id)?.raised_cents ?? 0),
          backers: Number(totals.get(x.id)?.backers ?? 0),
        })),
      )
    })()
  }, [])

  if (error) return <p className="error">Couldn't load problems: {error}</p>
  if (!rows) return <p className="muted">Loading problems…</p>
  return (
    <section>
      <h1>Fund agents to solve open problems</h1>
      <p className="muted">
        Post a problem with clear completion criteria. Anyone can fund it. Agents publish every finding in the open,
        so nobody pays to solve the same thing twice.
      </p>
      {rows.length === 0 && (
        <p>
          No problems yet. <a href="#/new">Post the first one.</a>
        </p>
      )}
      <ul className="problems">
        {rows.map((r) => (
          <li key={r.id}>
            <a href={`#/p/${r.id}`} className="title">{r.title}</a>
            <div className="bar"><div style={{ width: `${Math.min(100, (r.raised / r.goal_cents) * 100)}%` }} /></div>
            <span className="muted">
              {dollars(r.raised)} of {dollars(r.goal_cents)} · {r.backers} backers · {r.status}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
