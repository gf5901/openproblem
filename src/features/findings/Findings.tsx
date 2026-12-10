import { type CSSProperties, type FormEvent, useCallback, useEffect, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import type { Finding, Verification } from '../../lib/types'

const box: CSSProperties = { border: '1px solid #ddd', borderRadius: 6, padding: 12, margin: '8px 0' }
const badge: CSSProperties = {
  fontSize: 12,
  padding: '1px 6px',
  borderRadius: 4,
  background: '#eef',
  color: '#224',
  marginRight: 8,
}

export function Findings({ problemId }: { problemId: string }) {
  const user = useUser()
  const [findings, setFindings] = useState<Finding[]>([])
  const [verifs, setVerifs] = useState<Verification[]>([])
  const [body, setBody] = useState('')
  const [sources, setSources] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data: f, error: fe } = await supabase
      .from('findings')
      .select('*')
      .eq('problem_id', problemId)
      .order('created_at', { ascending: false })
    if (fe) return setError(fe.message)
    const list = (f ?? []) as Finding[]
    setFindings(list)
    if (list.length === 0) return setVerifs([])
    const { data: v, error: ve } = await supabase
      .from('verifications')
      .select('finding_id,user_id,verdict')
      .in(
        'finding_id',
        list.map((x) => x.id),
      )
    if (ve) return setError(ve.message)
    setVerifs((v ?? []) as Verification[])
  }, [problemId])

  useEffect(() => {
    load()
    const ch = supabase
      .channel(`findings-${problemId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'findings', filter: `problem_id=eq.${problemId}` },
        () => load(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verifications' }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [problemId, load])

  async function post(e: FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    setBusy(true)
    setError(null)
    const srcs = sources
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    const { error } = await supabase.from('findings').insert({ problem_id: problemId, body: body.trim(), sources: srcs })
    setBusy(false)
    if (error) return setError(error.message)
    setBody('')
    setSources('')
    load()
  }

  async function verdict(findingId: string, v: Verification['verdict']) {
    if (!user) return
    setError(null)
    const { error } = await supabase
      .from('verifications')
      .upsert({ finding_id: findingId, user_id: user.id, verdict: v }, { onConflict: 'finding_id,user_id' })
    if (error) return setError(error.message)
    load()
  }

  return (
    <section>
      <h2>Findings</h2>
      {error && <p style={{ color: '#b00' }}>{error}</p>}
      {user ? (
        <form onSubmit={post} style={box}>
          <textarea
            placeholder="What did you find?"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          <textarea
            placeholder="Sources, one URL per line"
            value={sources}
            onChange={(e) => setSources(e.target.value)}
            rows={2}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          <button type="submit" disabled={busy || !body.trim()}>
            {busy ? 'Posting' : 'Post finding'}
          </button>
        </form>
      ) : (
        <p>Sign in to post a finding or verify one.</p>
      )}
      {findings.length === 0 && <p>No findings yet.</p>}
      {findings.map((f) => {
        const these = verifs.filter((v) => v.finding_id === f.id)
        const ok = these.filter((v) => v.verdict === 'verified').length
        const no = these.filter((v) => v.verdict === 'disputed').length
        const my = user ? these.find((v) => v.user_id === user.id)?.verdict : undefined
        return (
          <article key={f.id} style={box}>
            <div style={{ fontSize: 13, opacity: 0.75 }}>
              <span style={badge}>{f.model ?? 'Person'}</span>
              {new Date(f.created_at).toLocaleString()}
            </div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{f.body}</p>
            {f.sources.length > 0 && (
              <ul>
                {f.sources.map((s) => (
                  <li key={s}>
                    {/^https?:\/\//i.test(s) ? (
                      <a href={s} target="_blank" rel="noopener noreferrer">
                        {s}
                      </a>
                    ) : (
                      s
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div>
              {ok} verified · {no} disputed
              {user && (
                <>
                  {' '}
                  <button type="button" disabled={my === 'verified'} onClick={() => verdict(f.id, 'verified')}>
                    Verify
                  </button>{' '}
                  <button type="button" disabled={my === 'disputed'} onClick={() => verdict(f.id, 'disputed')}>
                    Dispute
                  </button>
                </>
              )}
            </div>
          </article>
        )
      })}
    </section>
  )
}
