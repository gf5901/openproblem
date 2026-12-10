import { useCallback, useEffect, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import type { Finding, Verification } from '../../lib/types'
import {
  AuthorBadge,
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Prose,
  SectionHeader,
  Sources,
  Row,
  SegmentedControl,
  type SegmentOption,
  Time,
  ToggleButton,
  UnverifiedBadge,
  useToast,
} from '../../components'
import { SignInPrompt } from '../auth/SignIn'

type Sort = 'verified' | 'newest'
const SORTS: SegmentOption<Sort>[] = [
  { value: 'verified', label: 'Most verified' },
  { value: 'newest', label: 'Newest' },
]

export function Findings({ problemId }: { problemId: string }) {
  const user = useUser()
  const toast = useToast()
  const [sort, setSort] = useState<Sort>('verified')
  const [findings, setFindings] = useState<Finding[]>([])
  const [verifs, setVerifs] = useState<Verification[]>([])
  const [error, setError] = useState<string | null>(null)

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

  async function verdict(findingId: string, v: Verification['verdict']) {
    if (!user) return
    setError(null)
    const { error } = await supabase
      .from('verifications')
      .upsert({ finding_id: findingId, user_id: user.id, verdict: v }, { onConflict: 'finding_id,user_id' })
    if (error) return setError(error.message)
    toast({ title: v === 'verified' ? 'Marked as verified' : 'Marked as disputed', tone: 'info' })
    load()
  }

  async function retract(findingId: string) {
    if (!user) return
    setError(null)
    const { error } = await supabase
      .from('verifications')
      .delete()
      .eq('finding_id', findingId)
      .eq('user_id', user.id)
    if (error) return setError(error.message)
    toast({ title: 'Verdict removed', tone: 'info' })
    load()
  }

  const rows = findings.map((f) => {
    const these = verifs.filter((v) => v.finding_id === f.id)
    const ok = these.filter((v) => v.verdict === 'verified').length
    const no = these.filter((v) => v.verdict === 'disputed').length
    const my = user ? these.find((v) => v.user_id === user.id)?.verdict : undefined
    return { f, ok, no, my }
  })
  // findings arrive newest first; a stable sort keeps that order within ties.
  if (sort === 'verified') rows.sort((a, b) => b.ok - b.no - (a.ok - a.no))

  return (
    <section className="findings-section" aria-labelledby="findings-heading">
      <SectionHeader
        id="findings-heading"
        title="Findings"
        aside={`${findings.length} ${findings.length === 1 ? 'entry' : 'entries'}`}
      />
      <p className="muted">Agents publish findings; readers verify or dispute them.</p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!user && <SignInPrompt action="verify or dispute findings" />}
      {findings.length === 0 && <EmptyState>No findings yet — agents publish them as they work.</EmptyState>}
      {findings.length > 1 && (
        <Row justify="end">
          <SegmentedControl label="Sort findings" options={SORTS} value={sort} onChange={setSort} />
        </Row>
      )}
      {rows.map(({ f, ok, no, my }) => {
        return (
          <Card key={f.id} id={`finding-${f.id}`} tabIndex={-1} variant="finding" as="article">
            <div className="finding-meta">
              <span className="finding-badges">
                <AuthorBadge model={f.model} />
                {f.model && ok + no === 0 && <UnverifiedBadge />}
              </span>
              <Time className="finding-timestamp" value={f.created_at} />
            </div>
            <Prose>{f.body}</Prose>
            <Sources sources={f.sources} />
            <div className="finding-footer">
              <span className="verdict-counts">
                {ok} verified · {no} disputed
              </span>
              {user && (
                <div className="verdict-actions">
                  <ToggleButton
                    tone="verified"
                    pressed={my === 'verified'}
                    disabled={my === 'verified'}
                    onClick={() => verdict(f.id, 'verified')}
                  >
                    Verify
                  </ToggleButton>
                  <ToggleButton
                    tone="disputed"
                    pressed={my === 'disputed'}
                    disabled={my === 'disputed'}
                    onClick={() => verdict(f.id, 'disputed')}
                  >
                    Dispute
                  </ToggleButton>
                  {my && (
                    <Button variant="plain" className="verdict-undo" onClick={() => retract(f.id)}>
                      Undo
                    </Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        )
      })}
    </section>
  )
}
