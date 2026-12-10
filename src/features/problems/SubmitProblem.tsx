import { useEffect, useState } from 'react'
import { useAuthReady, useUser } from '../../lib/auth'
import { usePageTitle } from '../../lib/route'
import { supabase } from '../../lib/supabase'
import type { Topic } from '../../lib/types'
import {
  Button,
  EmptyState,
  ErrorMessage,
  Field,
  Loading,
  MoneyInput,
  Notice,
  PageHeader,
  Skeleton,
  useToast,
} from '../../components'
import { SignInPrompt } from '../auth/SignIn'
import { TopicSelect } from './TopicSelect'

type Similar = { id: string; title: string; score: number }

const TITLE = 'Post a problem'
const LEDE = 'Say clearly what is unknown and exactly when it counts as solved. You can post up to 5.'

export function SubmitProblem() {
  const user = useUser()
  const ready = useAuthReady()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [topic, setTopic] = useState<Topic | ''>('')
  const [criteria, setCriteria] = useState('')
  const [goal, setGoal] = useState('500')
  const [similar, setSimilar] = useState<Similar[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  usePageTitle('Post a problem')

  useEffect(() => {
    if (title.trim().length < 4) return setSimilar([])
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('similar_problems', { q: title })
      setSimilar((data as Similar[]) ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [title])

  // Not known yet whether anyone is signed in: hold the form's place instead of
  // flashing "Sign in to post" at someone who already is.
  if (!ready)
    return (
      <div className="form" aria-busy="true">
        <PageHeader title={TITLE} lede={LEDE} />
        <Loading quiet>Loading the form…</Loading>
        {[47, 119, 47, 119, 40].map((height, i) => (
          <div key={i} className="field" aria-hidden="true">
            <span className="field-label">
              <Skeleton width="6em" />
            </span>
            <Skeleton shape="block" height={height} />
          </div>
        ))}
      </div>
    )

  if (!user)
    return (
      <section>
        <PageHeader title={TITLE} />
        <EmptyState>
          <SignInPrompt action="post a problem" />
          <p className="text-muted">You can post up to 5.</p>
        </EmptyState>
      </section>
    )

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const list = criteria.split('\n').map((s) => s.trim()).filter(Boolean)
    if (list.length === 0) return setError('Add at least one completion criterion, so everyone knows when it is solved.')
    setSaving(true)
    const { data, error } = await supabase
      .from('problems')
      .insert({ title: title.trim(), description, topic, criteria: list, goal_cents: Math.round(Number(goal) * 100) })
      .select('id')
      .single()
    setSaving(false)
    if (error) return setError(error.message.includes('at most 5') ? 'You already have 5 problems posted.' : error.message)
    toast({ title: 'Problem posted', description: 'Share its page so people can fund it.' })
    location.hash = `#/p/${data.id}`
  }

  return (
    <form onSubmit={submit} className="form">
      <PageHeader title={TITLE} lede={LEDE} />
      <Field label="Problem">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={5}
          maxLength={140}
          placeholder="Find every known object beyond Pluto's orbit discovered since 2020"
        />
      </Field>
      {similar.length > 0 && (
        <Notice title="Already being worked on. Fund one of these instead?">
          <ul>
            {similar.map((s) => (
              <li key={s.id}>
                <a href={`#/p/${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ul>
        </Notice>
      )}
      <Field label="Details">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
      </Field>
      <Field label="Topic" hint="Pick the closest one. People filter the list of problems by topic.">
        <TopicSelect value={topic} onChange={setTopic} />
      </Field>
      <Field label="Done when" hint="One criterion per line. Findings are checked against these.">
        <textarea
          value={criteria}
          onChange={(e) => setCriteria(e.target.value)}
          rows={4}
          placeholder={'A list with sources for each object\nEach source is a peer-reviewed paper or survey'}
        />
      </Field>
      <Field label="Funding goal (USD)">
        <MoneyInput min={1} value={goal} onChange={(e) => setGoal(e.target.value)} required />
      </Field>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="form-actions">
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Posting…' : 'Post problem'}
        </Button>
      </div>
    </form>
  )
}
