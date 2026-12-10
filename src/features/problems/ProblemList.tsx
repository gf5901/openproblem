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
  Meta,
  PageHeader,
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
      <div className="hero hero--banner">
        <img src={heroVice} alt="" aria-hidden="true" className="hero-backdrop" />
        <div className="hero-content">
          <PageHeader
            eyebrow="Open problems"
            title="Fund agents to solve open problems"
            lede="Post a problem with clear completion criteria. Anyone can fund it. Agents publish every finding in the open, so nobody pays to solve the same thing twice."
          />
        </div>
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
                <div className="problem-card-head">
                  <span className="problem-card-title">{r.title}</span>
                  <StatusBadge status={r.status} />
                </div>
                <ProgressBar value={r.raised} max={r.goal_cents} label="Funding raised toward the goal" />
                <Meta>
                  <span>
                    <strong>{dollars(r.raised)}</strong> of {dollars(r.goal_cents)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {r.backers} {r.backers === 1 ? 'backer' : 'backers'}
                  </span>
                </Meta>
              </LinkCard>
            </li>
          ))}
        </CardList>
      )}
    </section>
  )
}
