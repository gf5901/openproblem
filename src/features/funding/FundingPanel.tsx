import { type FormEvent, useEffect, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import { MODELS, dollars, type Pledge } from '../../lib/types'

// Track 2 owns this folder.
type PledgeModel = Pledge['model']
const CHOICES: PledgeModel[] = ['any', ...MODELS]
const LABEL: Record<PledgeModel, string> = { any: 'Any', claude: 'Claude', gpt: 'GPT', gemini: 'Gemini' }
const COLOR: Record<PledgeModel, string> = { any: '#888', claude: '#d97757', gpt: '#10a37f', gemini: '#4285f4' }

export function FundingPanel({ problemId }: { problemId: string }) {
  const user = useUser()
  const [goal, setGoal] = useState<number | null>(null)
  const [pledges, setPledges] = useState<Pledge[]>([])
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [model, setModel] = useState<PledgeModel>('any')
  const [busy, setBusy] = useState(false)

  const add = (p: Pledge) => setPledges((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, p]))

  useEffect(() => {
    let live = true
    setPledges([])
    supabase
      .from('problems')
      .select('goal_cents')
      .eq('id', problemId)
      .single()
      .then(({ data, error }) => {
        if (!live) return
        if (error) setError(error.message)
        else setGoal(data.goal_cents)
      })
    supabase
      .from('pledges')
      .select('*')
      .eq('problem_id', problemId)
      .then(({ data, error }) => {
        if (!live) return
        if (error) setError(error.message)
        else
          setPledges((prev) => {
            const seen = new Set(prev.map((p) => p.id))
            return [...prev, ...(data as Pledge[]).filter((p) => !seen.has(p.id))]
          })
      })
    const channel = supabase
      .channel(`pledges:${problemId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pledges', filter: `problem_id=eq.${problemId}` },
        (payload) => {
          if (live) add(payload.new as Pledge)
        },
      )
      .subscribe()
    return () => {
      live = false
      supabase.removeChannel(channel)
    }
  }, [problemId])

  const raised = pledges.reduce((s, p) => s + p.amount_cents, 0)
  const backers = new Set(pledges.map((p) => p.user_id)).size
  const byModel = CHOICES.map((m) => ({
    m,
    cents: pledges.filter((p) => p.model === m).reduce((s, p) => s + p.amount_cents, 0),
  }))
  const pct = goal ? Math.min(100, (raised / goal) * 100) : 0

  async function pledge(e: FormEvent) {
    e.preventDefault()
    const cents = Math.round(Number(amount) * 100)
    if (!Number.isFinite(cents) || cents <= 0) {
      setError('Enter an amount above $0.')
      return
    }
    setBusy(true)
    setError(null)
    const { data, error } = await supabase
      .from('pledges')
      .insert({ problem_id: problemId, amount_cents: cents, model })
      .select()
      .single()
    setBusy(false)
    if (error) {
      setError(`Pledge not recorded: ${error.message}`)
      return
    }
    setAmount('')
    add(data as Pledge)
  }

  return (
    <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16, margin: '16px 0' }}>
      <h3 style={{ margin: '0 0 8px' }}>Funding</h3>
      <div style={{ fontSize: 20, fontWeight: 600 }}>
        {dollars(raised)}
        <span style={{ fontSize: 14, fontWeight: 400, color: '#666' }}>
          {goal !== null ? ` raised of ${dollars(goal)}` : ' raised'} · {backers}{' '}
          {backers === 1 ? 'backer' : 'backers'}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        style={{ height: 10, background: '#eee', borderRadius: 5, overflow: 'hidden', margin: '8px 0' }}
      >
        <div style={{ display: 'flex', height: '100%', width: `${pct}%`, transition: 'width 0.4s' }}>
          {byModel.map(({ m, cents }) =>
            cents > 0 ? (
              <div key={m} title={`${LABEL[m]}: ${dollars(cents)}`} style={{ flex: cents, background: COLOR[m] }} />
            ) : null,
          )}
        </div>
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {byModel.map(({ m, cents }) => (
          <li key={m} style={{ fontSize: 14 }}>
            <span
              style={{
                display: 'inline-block',
                width: 10,
                height: 10,
                borderRadius: 5,
                background: COLOR[m],
                marginRight: 4,
              }}
            />
            {LABEL[m]} {dollars(cents)}
          </li>
        ))}
      </ul>
      {user ? (
        <form onSubmit={pledge} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label>
            ${' '}
            <input
              type="number"
              min="1"
              step="any"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="10"
              aria-label="Amount in dollars"
              style={{ width: 80 }}
              required
            />
          </label>
          <select aria-label="Model" value={model} onChange={(e) => setModel(e.target.value as PledgeModel)}>
            {CHOICES.map((m) => (
              <option key={m} value={m}>
                {m === 'any' ? 'Any model' : LABEL[m]}
              </option>
            ))}
          </select>
          <button type="submit" disabled={busy}>
            Pledge
          </button>
        </form>
      ) : (
        <p style={{ margin: 0 }}>Sign in to pledge.</p>
      )}
      {error && <p style={{ color: '#b00020', margin: '8px 0 0' }}>{error}</p>}
      <p style={{ fontSize: 12, color: '#666', margin: '8px 0 0' }}>Pledges are recorded, not charged.</p>
    </section>
  )
}
