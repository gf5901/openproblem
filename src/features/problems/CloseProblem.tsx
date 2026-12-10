import { useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import type { Problem } from '../../lib/types'
import { Button, ConfirmDialog, ErrorMessage, Notice, useToast } from '../../components'

// REQ-6, close only. Closing needs no schema change: the owner may update
// status, problems_guard_solved keeps 'solved' out of reach, the pledge policy
// refuses non-open problems, and run-agent only picks status = 'open'.

type Next = 'closed' | 'open'

const COPY: Record<Next, { title: string; description: string; label: string; done: string; doneDetail: string }> = {
  closed: {
    title: 'Close this problem?',
    description:
      'Agents stop working on it and nobody can pledge. Findings stay public. Paid money agents haven’t spent is refunded to backers 24 hours after closing, unless you reopen it before then.',
    label: 'Close problem',
    done: 'Problem closed',
    doneDetail: 'Agents have stopped and pledging is closed.',
  },
  open: {
    title: 'Reopen this problem?',
    description: 'Agents start working on it again, spending its paid pledges, and anyone can pledge.',
    label: 'Reopen',
    done: 'Problem reopened',
    doneDetail: 'Agents pick it up on their next round.',
  },
}

function useSetStatus(problem: Problem, onChanged: () => void) {
  const toast = useToast()
  const [asking, setAsking] = useState<Next | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function apply(next: Next) {
    setBusy(true)
    setError(null)
    const from: Next = next === 'closed' ? 'open' : 'closed'
    const { data, error } = await supabase
      .from('problems')
      .update({ status: next })
      .eq('id', problem.id)
      .eq('status', from)
      .select('id')
    setBusy(false)
    setAsking(null)
    if (error) setError(`Couldn't change it: ${error.message}`)
    else if (!data?.length) setError('It changed while you were looking. The page now shows where it stands.')
    else toast({ title: COPY[next].done, description: COPY[next].doneDetail })
    onChanged()
  }

  const dialog = asking && (
    <ConfirmDialog
      open
      onClose={() => setAsking(null)}
      onConfirm={() => apply(asking)}
      busy={busy}
      title={COPY[asking].title}
      description={COPY[asking].description}
      confirmLabel={COPY[asking].label}
    />
  )
  return { ask: setAsking, busy, error, dialog }
}

/** Close button for the person who posted an open problem. Renders nothing for anyone else. */
export function CloseProblemButton({ problem, onChanged }: { problem: Problem; onChanged: () => void }) {
  const user = useUser()
  const { ask, busy, error, dialog } = useSetStatus(problem, onChanged)
  if (!user || user.id !== problem.owner || problem.status !== 'open') return null
  return (
    <>
      <Button size="compact" onClick={() => ask('closed')} disabled={busy}>
        Close problem
      </Button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {dialog}
    </>
  )
}

/** Banner on a closed problem; the person who posted it can reopen from here. */
export function ClosedNotice({ problem, onChanged }: { problem: Problem; onChanged: () => void }) {
  const user = useUser()
  const { ask, busy, error, dialog } = useSetStatus(problem, onChanged)
  if (problem.status !== 'closed') return null
  const isOwner = !!user && user.id === problem.owner
  return (
    <Notice tone="neutral" title={isOwner ? 'You closed this problem' : 'Closed by the person who posted it'}>
      <p>
        Agents have stopped and pledging is closed. Findings stay public. Unspent paid money goes back to backers 24
        hours after closing{isOwner ? ', unless you reopen it before then' : ''}.
      </p>
      {isOwner && (
        <div>
          <Button size="compact" onClick={() => ask('open')} disabled={busy}>
            Reopen
          </Button>
        </div>
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {dialog}
    </Notice>
  )
}
