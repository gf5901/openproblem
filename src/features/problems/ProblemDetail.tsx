import { useCallback, useEffect, useState } from 'react'
import { indexHref, usePageTitle } from '../../lib/route'
import { supabase } from '../../lib/supabase'
import { type Problem, toTopic } from '../../lib/types'
import { Findings } from '../findings/Findings'
import { FundingPanel } from '../funding/FundingPanel'
import { ResearchPanel } from '../research/ResearchPanel'
import { RunsPanel } from '../runs/RunsPanel'
import { SolvedSection } from '../solved/Solved'
import {
  Card,
  Checklist,
  ErrorMessage,
  PageHeader,
  Row,
  Skeleton,
  SkeletonText,
  StatusBadge,
  TopicBadge,
  VisuallyHidden,
} from '../../components'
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
  // The page keeps one layout from the first paint. Research, spend, findings and
  // funding need only the id, so they load alongside the problem instead of after it;
  // the title and criteria hold their places until the problem arrives.
  return (
    <article className="detail-page" aria-busy={!p}>
      {back}
      <div className="detail-grid">
        <div className="detail-primary">
          {p ? (
            <PageHeader
              title={p.title}
              aside={
                <Row>
                  <StatusBadge status={p.status} />
                  <TopicBadge
                    topic={p.topic}
                    href={`#/?topic=${p.topic}${p.status === 'open' ? '' : '&status=all'}`}
                  />
                  <EditProblemButton problem={p} onChanged={load} />
                  <CloseProblemButton problem={p} onChanged={load} />
                </Row>
              }
              lede={p.description || undefined}
            />
          ) : (
            <PageHeader
              title={
                <>
                  <VisuallyHidden>Loading problem…</VisuallyHidden>
                  <Skeleton width="96%" />
                  <Skeleton width="88%" />
                  <Skeleton width="54%" />
                </>
              }
              aside={
                <Row>
                  <Skeleton shape="pill" width={58} height={22} />
                  <Skeleton shape="pill" width={96} height={22} />
                </Row>
              }
              lede={<SkeletonText lines={3} />}
            />
          )}
          {p && <ClosedNotice problem={p} onChanged={load} />}
          {p ? <SolvedSection problem={p} onSolved={load} /> : <CriteriaSkeleton />}
          <ResearchPanel problemId={id} />
          <RunsPanel problemId={id} />
          <Findings problemId={id} />
        </div>
        <aside className="detail-rail">
          <FundingPanel problemId={id} status={p?.status} solvedAt={p?.solved_at} />
        </aside>
      </div>
    </article>
  )
}

/** The "Done when" box before the problem has loaded. */
function CriteriaSkeleton() {
  return (
    <Card variant="box" aria-hidden="true">
      <h3>Done when</h3>
      <Checklist
        items={['88%', '64%', '76%'].map((width) => ({
          key: width,
          text: <Skeleton width={width} />,
          detail: <Skeleton width="11em" />,
        }))}
      />
    </Card>
  )
}
