import { Findings } from '../findings/Findings'
import { FundingPanel } from '../funding/FundingPanel'

// Track 1 owns the header; the panels belong to Tracks 2 and 3.
export function ProblemDetail({ id }: { id: string }) {
  return (
    <article>
      <p>Problem {id}</p>
      <FundingPanel problemId={id} />
      <Findings problemId={id} />
    </article>
  )
}
