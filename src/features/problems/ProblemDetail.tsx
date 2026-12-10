import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Problem } from '../../lib/types'
import { Findings } from '../findings/Findings'
import { FundingPanel } from '../funding/FundingPanel'
import { RunsPanel } from '../runs/RunsPanel'
import { Card, Checklist, ErrorMessage, Loading, PageHeader, StatusBadge } from '../../components'

export function ProblemDetail({ id }: { id: string }) {
  const [p, setP] = useState<Problem | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    supabase
      .from('problems')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) => (error ? setError(error.message) : setP(data as Problem)))
  }, [id])

  const back = (
    <a href="#/" className="back-link">
      ← Index
    </a>
  )
  if (error)
    return (
      <>
        {back}
        <ErrorMessage>Couldn't load this problem: {error}</ErrorMessage>
      </>
    )
  if (!p) return <Loading>Loading problem…</Loading>
  return (
    <article className="detail-page">
      {back}
      <div className="detail-grid">
        <div className="detail-primary">
          <PageHeader title={p.title} aside={<StatusBadge status={p.status} />} lede={p.description || undefined} />
          <Card variant="box" as="section" aria-labelledby="criteria-title">
            <h3 id="criteria-title">Done when</h3>
            <Checklist items={p.criteria} />
          </Card>
          <RunsPanel problemId={id} />
          <Findings problemId={id} />
        </div>
        <aside className="detail-rail">
          <FundingPanel problemId={id} />
        </aside>
      </div>
    </article>
  )
}
