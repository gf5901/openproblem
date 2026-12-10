import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useUser } from '../../lib/auth'
import { HAS_AGENT, MIN_RUN_CENTS, leftCents } from '../../lib/budget'
import { supabase } from '../../lib/supabase'
import { type BudgetRow, MODELS, dollars, type Pledge, type Problem } from '../../lib/types'
import { startCheckout } from '../payments/checkout'
import {
  Breakdown,
  Button,
  Card,
  ErrorMessage,
  Eyebrow,
  Legend,
  MODEL_LABEL,
  MoneyInput,
  modelColor,
  type PledgeModel,
  SegmentedBar,
  Select,
  type SelectOption,
  Skeleton,
  Stat,
  useToast,
} from '../../components'
import { SignInPrompt } from '../auth/SignIn'

// Track 2 owns this folder.
const CHOICES: PledgeModel[] = ['any', ...MODELS]
const MODEL_OPTIONS: SelectOption<PledgeModel>[] = CHOICES.map((m) => ({
  value: m,
  label: m === 'any' ? 'Any model' : MODEL_LABEL[m],
  color: modelColor(m),
  description:
    m === 'any' ? 'Spent by whichever agent runs' : HAS_AGENT[m] ? undefined : 'No agent yet: waits until one exists',
}))

export function FundingPanel({
  problemId,
  status,
  solvedAt = null,
}: {
  problemId: string
  /** Leave undefined while the problem itself is loading: the pledge form waits for it. */
  status: Problem['status'] | undefined
  solvedAt?: string | null
}) {
  const user = useUser()
  const toast = useToast()
  const [goal, setGoal] = useState<number | null>(null)
  const [pledges, setPledges] = useState<Pledge[]>([])
  // The goal and the pledges, until each has answered. The figures wait for
  // both, so the panel never shows "$0 pledged" for money it hasn't counted yet.
  const [awaiting, setAwaiting] = useState(2)
  const [budget, setBudget] = useState<BudgetRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [model, setModel] = useState<PledgeModel>('any')
  const [busy, setBusy] = useState(false)
  const [pulseKey, setPulseKey] = useState(0)
  const hydrated = useRef(false)
  // Read inside the realtime handler, which is set up once per problem.
  const latest = useRef({ userId: null as string | null, toast })
  useEffect(() => {
    latest.current = { userId: user?.id ?? null, toast }
  })

  const add = (p: Pledge, isLive = false) =>
    setPledges((prev) => {
      if (prev.some((x) => x.id === p.id)) return prev
      if (isLive && hydrated.current) setPulseKey((k) => k + 1)
      return [...prev, p]
    })

  useEffect(() => {
    let live = true
    hydrated.current = false
    setPledges([])
    setAwaiting(2)
    supabase
      .from('problems')
      .select('goal_cents')
      .eq('id', problemId)
      .single()
      .then(({ data, error }) => {
        if (!live) return
        setAwaiting((n) => n - 1)
        if (error) setError(error.message)
        else setGoal(data.goal_cents)
      })
    setBudget([])
    // Only for the "already spent" warning, so a failed load just shows no warning.
    supabase
      .from('problem_budget')
      .select('*')
      .eq('problem_id', problemId)
      .then(({ data }) => {
        if (live && data) setBudget(data as BudgetRow[])
      })
    supabase
      .from('pledges')
      .select('*')
      .eq('problem_id', problemId)
      .then(({ data, error }) => {
        if (!live) return
        setAwaiting((n) => n - 1)
        if (error) setError(error.message)
        else {
          hydrated.current = true
          setPledges((prev) => {
            const seen = new Set(prev.map((p) => p.id))
            return [...prev, ...(data as Pledge[]).filter((p) => !seen.has(p.id))]
          })
        }
      })
    const channel = supabase
      .channel(`pledges:${problemId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pledges', filter: `problem_id=eq.${problemId}` },
        (payload) => {
          if (live) add(payload.new as Pledge, true)
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'pledges', filter: `problem_id=eq.${problemId}` },
        (payload) => {
          // Status changes (recorded -> paid / refunded) are server-set.
          const next = payload.new as Pledge
          if (!live) return
          setPledges((prev) => prev.map((p) => (p.id === next.id ? next : p)))
          if (next.status === 'paid') {
            setPulseKey((k) => k + 1)
            if (next.user_id === latest.current.userId)
              latest.current.toast({
                title: `Payment received: ${dollars(next.amount_cents)}`,
                description: 'Your pledge now funds agents.',
              })
          }
        },
      )
      // Abandoned checkouts are deleted; delete events can't be filtered, so match by id.
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'pledges' }, (payload) => {
        const id = (payload.old as { id?: string }).id
        if (live && id) setPledges((prev) => prev.filter((p) => p.id !== id))
      })
      .subscribe()
    return () => {
      live = false
      supabase.removeChannel(channel)
    }
  }, [problemId])

  // What's left of each pledge after refunds counts toward the goal, paid or not.
  const sum = (ps: Pledge[]) => ps.reduce((s, p) => s + p.amount_cents - (p.refunded_cents ?? 0), 0)
  const active = pledges.filter((p) => p.status !== 'refunded')
  const raised = sum(active)
  const paid = sum(pledges.filter((p) => p.status === 'paid'))
  const unpaid = sum(pledges.filter((p) => p.status === 'recorded'))
  const refunded = pledges.reduce((s, p) => s + (p.refunded_cents ?? 0), 0)
  const backers = new Set(active.map((p) => p.user_id ?? p.id)).size // a deleted account still counts once per pledge
  const byModel = CHOICES.map((m) => ({
    m,
    cents: sum(active.filter((p) => p.model === m)),
  }))

  // Agents can't spend the paid money in the chosen pool: spent down to the
  // runner's minimum, or never enough paid to start a run.
  const pool = budget.find((b) => b.pool === model)
  const poolDrained =
    HAS_AGENT[model] &&
    pool !== undefined &&
    Number(pool.funded_cents) > 0 &&
    leftCents(pool) < MIN_RUN_CENTS
  const poolSpent = poolDrained && Number(pool.spent_cents) > 0

  async function pledge(e: FormEvent) {
    e.preventDefault()
    const cents = Math.round(Number(amount) * 100)
    if (!Number.isFinite(cents) || cents < 100) {
      setError('Pledge at least $1.')
      return
    }
    setBusy(true)
    setError(null)
    // On success the browser leaves for Stripe Checkout and comes back to this page.
    const failed = await startCheckout(problemId, cents, model)
    setBusy(false)
    if (failed) setError(`Checkout didn't start: ${failed}`)
  }

  const loading = awaiting > 0
  const money = (cents: number) => (loading ? <Skeleton width="2.4em" /> : dollars(cents))

  return (
    <Card variant="panel" as="section" aria-labelledby="funding-heading" aria-busy={loading}>
      <Eyebrow id="funding-heading">Funding</Eyebrow>
      <Stat
        value={money(raised)}
        pulse={pulseKey}
        label={
          loading ? (
            <Skeleton width="12em" />
          ) : (
            `${goal !== null ? `pledged of ${dollars(goal)}` : 'pledged'} · ${backers} ${backers === 1 ? 'backer' : 'backers'}`
          )
        }
      />
      <SegmentedBar
        label="Funding pledged toward the goal"
        max={goal ?? 0}
        segments={byModel.map(({ m, cents }) => ({
          key: m,
          label: `${MODEL_LABEL[m]}: ${dollars(cents)}`,
          value: cents,
          color: modelColor(m),
        }))}
      />
      <Legend
        label="Pledged by model"
        items={byModel.map(({ m, cents }) => ({
          key: m,
          label: MODEL_LABEL[m],
          color: modelColor(m),
          value: money(cents),
        }))}
      />
      <Breakdown
        label="Pledged by payment status"
        rows={[
          { key: 'paid', label: 'Paid', value: money(paid) },
          { key: 'recorded', label: 'Awaiting payment', value: money(unpaid) },
          ...(refunded > 0 ? [{ key: 'refunded', label: 'Refunded', value: dollars(refunded) }] : []),
        ]}
      />
      {status === undefined ? (
        // The problem is still loading: hold the place of what comes next, the form or one line.
        user ? (
          <div className="pledge-form" aria-hidden="true">
            <Skeleton shape="block" height={40} />
            <Skeleton shape="block" height={40} />
            <Skeleton shape="pill" height={40} />
          </div>
        ) : (
          <p className="funding-resolution" aria-hidden="true">
            <Skeleton width="80%" />
          </p>
        )
      ) : status === 'solved' ? (
        <p className="funding-resolution" role="status">
          Solved{solvedAt ? ` on ${new Date(solvedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}` : ''}.
          Pledging is closed and agents have stopped.
        </p>
      ) : status === 'closed' ? (
        <p className="funding-resolution" role="status">
          Closed by the person who posted it. Pledging is closed and agents have stopped.
        </p>
      ) : user ? (
        <form onSubmit={pledge} className="pledge-form">
          <MoneyInput
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="10"
            aria-label="Amount in dollars"
            required
          />
          <Select aria-label="Model" options={MODEL_OPTIONS} value={model} onChange={setModel} />
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? 'Opening checkout…' : 'Pledge'}
          </Button>
        </form>
      ) : (
        <SignInPrompt action="pledge" />
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {user && status === 'open' && (model === 'gpt' || model === 'gemini') && (
        <p className="muted" role="status">
          {MODEL_LABEL[model]} has no agent yet. Money pledged to it waits until one exists; it is never moved to
          Claude.
        </p>
      )}
      {user && status === 'open' && poolDrained && (
        <p className="muted" role="status">
          {poolSpent
            ? `Agents have already spent the paid money for ${model === 'any' ? 'any model' : MODEL_LABEL[model]} on this problem.`
            : `The paid money for ${model === 'any' ? 'any model' : MODEL_LABEL[model]} is under the ${dollars(MIN_RUN_CENTS)} a run needs, so agents can't start on it.`}{' '}
          A new pledge funds more runs only once it is paid.
        </p>
      )}
      <p className="panel-footnote">
        Pledges are paid through Stripe. Only paid money funds agents; unpaid checkouts are dropped after 30 minutes.
        Pledging accepts the <a href="#/terms">terms</a> and <a href="#/refunds">refund policy</a>.
      </p>
    </Card>
  )
}
