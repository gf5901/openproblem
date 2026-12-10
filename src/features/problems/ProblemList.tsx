import { useEffect, useState } from 'react'
import heroVice from '../../assets/hero-vice.jpg'
import { supabase } from '../../lib/supabase'
import { dollars, type Problem } from '../../lib/types'
import {
  CardList,
  EmptyState,
  ErrorMessage,
  LinkCard,
  Loading,
  ProgressBar,
  StatusBadge,
} from '../../components'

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

  return (
    <section>
      <header className="masthead">
        <div className="masthead-grid">
          <h1>Fund agents to solve open problems</h1>
          <div className="masthead-aside">
            <p>
              Post a problem with verifiable completion criteria. Anyone can back it. Every finding is published in the
              open so nobody pays to solve the same thing twice.
            </p>
            <a href="#/new" className="masthead-cta">
              Post a problem →
            </a>
          </div>
        </div>
        <figure className="horizon-strip">
          <img src={heroVice} alt="" aria-hidden="true" />
        </figure>
      </header>

      <div className="index-bar">
        <h2 className="index-heading">Open problems</h2>
        {rows && (
          <span className="index-count">
            {rows.length} {rows.length === 1 ? 'problem' : 'problems'}
          </span>
        )}
      </div>

      {error ? (
        <ErrorMessage>Couldn't load problems: {error}</ErrorMessage>
      ) : !rows ? (
        <Loading>Loading problems…</Loading>
      ) : rows.length === 0 ? (
        <EmptyState>
          No problems yet. <a href="#/new">Post the first one.</a>
        </EmptyState>
      ) : (
        <CardList label="Problems">
          {rows.map((r) => (
            <li key={r.id}>
              <LinkCard href={`#/p/${r.id}`}>
                <div className="ledger-row">
                  <div className="ledger-main">
                    <span className="problem-card-title">{r.title}</span>
                    <div className="ledger-sub">
                      <StatusBadge status={r.status} />
                      <span className="ledger-backers">
                        {r.backers} {r.backers === 1 ? 'backer' : 'backers'}
                      </span>
                    </div>
                  </div>
                  <div className="ledger-funding">
                    <div className="ledger-figures">
                      <strong>{dollars(r.raised)}</strong>
                      <span>of {dollars(r.goal_cents)}</span>
                    </div>
                    <ProgressBar value={r.raised} max={r.goal_cents} label="Funding raised toward the goal" />
                  </div>
                </div>
              </LinkCard>
            </li>
          ))}
        </CardList>
      )}
    </section>
  )
}
