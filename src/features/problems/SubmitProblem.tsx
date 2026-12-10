import { useEffect, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'

type Similar = { id: string; title: string; score: number }

export function SubmitProblem() {
  const user = useUser()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [criteria, setCriteria] = useState('')
  const [goal, setGoal] = useState('500')
  const [similar, setSimilar] = useState<Similar[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (title.trim().length < 4) return setSimilar([])
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('similar_problems', { q: title })
      setSimilar((data as Similar[]) ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [title])

  if (!user) return <p>Sign in to post a problem. You can post up to 5.</p>

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const list = criteria.split('\n').map((s) => s.trim()).filter(Boolean)
    if (list.length === 0) return setError('Add at least one completion criterion, so everyone knows when it is solved.')
    setSaving(true)
    const { data, error } = await supabase
      .from('problems')
      .insert({ title: title.trim(), description, criteria: list, goal_cents: Math.round(Number(goal) * 100) })
      .select('id')
      .single()
    setSaving(false)
    if (error) return setError(error.message.includes('at most 5') ? 'You already have 5 problems posted.' : error.message)
    location.hash = `#/p/${data.id}`
  }

  return (
    <form onSubmit={submit} className="form">
      <h1>Post a problem</h1>
      <label>
        Problem
        <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={5} maxLength={140}
          placeholder="Find every known object beyond Pluto's orbit discovered since 2020" />
      </label>
      {similar.length > 0 && (
        <div className="similar">
          <strong>Already being worked on. Fund one of these instead?</strong>
          <ul>
            {similar.map((s) => (
              <li key={s.id}><a href={`#/p/${s.id}`}>{s.title}</a></li>
            ))}
          </ul>
        </div>
      )}
      <label>
        Details
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
      </label>
      <label>
        Done when (one per line)
        <textarea value={criteria} onChange={(e) => setCriteria(e.target.value)} rows={4}
          placeholder={'A list with sources for each object\nEach source is a peer-reviewed paper or survey'} />
      </label>
      <label>
        Funding goal (USD)
        <input type="number" min={1} value={goal} onChange={(e) => setGoal(e.target.value)} required />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Posting' : 'Post problem'}</button>
    </form>
  )
}
