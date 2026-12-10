import { useCallback, useEffect, useState } from 'react'
import { indexHref, usePageTitle } from '../../lib/route'
import { supabase } from '../../lib/supabase'
import { type Problem, toTopic } from '../../lib/types'
import { Findings } from '../findings/Findings'
import { FundingPanel } from '../funding/FundingPanel'
import { ResearchPanel } from '../research/ResearchPanel'
import { RunsPanel } from '../runs/RunsPanel'
import { SolvedSection } from '../solved/Solved'
import { ErrorMessage, Loading, PageHeader, Row, StatusBadge, TopicBadge } from '../../components'
import { CloseProblemButton, ClosedNotice } from './CloseProblem'
import { EditProblemButton } from './EditProblem'

export function ProblemDetail({ id }: { id: string }) {
  const [p, setP] = useState<Problem | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(() => {
    supabase
      .from('problems')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) =>
        error ? setError(error.message) : setP({ ...data, topic: toTopic(data.topic) } as Problem),
      )
  }, [id])
  useEffect(load, [load])
  usePageTitle(p?.title)

  // Back to the list as the person left it, filters included. The topic links to
  // that topic's list: open problems, or every status when this one isn't open,
  // so the list always has the problem it was reached from.
  const back = (
    <a href={indexHref()} className="back-link">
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
          <PageHeader
            title={p.title}
            aside={
              <Row>
                <StatusBadge status={p.status} />
                <TopicBadge topic={p.topic} href={`#/?topic=${p.topic}${p.status === 'open' ? '' : '&status=all'}`} />
                <EditProblemButton problem={p} onChanged={load} />
                <CloseProblemButton problem={p} onChanged={load} />
              </Row>
            }
            lede={p.description || undefined}
          />
          <ClosedNotice problem={p} onChanged={load} />
          <SolvedSection problem={p} onSolved={load} />
          <ResearchPanel problemId={id} />
          <RunsPanel problemId={id} />
          <Findings problemId={id} />
        </div>
        <aside className="detail-rail">
          <FundingPanel problemId={id} status={p.status} solvedAt={p.solved_at} />
        </aside>
      </div>
    </article>
  )
}
