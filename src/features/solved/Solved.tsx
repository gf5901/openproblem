import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import type { Criterion, CriterionLink, Finding, Problem, Proposal, Verification } from '../../lib/types'
import {
  Button,
  Card,
  Checklist,
  ConfirmDialog,
  Dialog,
  ErrorMessage,
  Field,
  Notice,
  Row,
  Skeleton,
  useToast,
} from '../../components'
import { SignInPrompt } from '../auth/SignIn'

// REQ-2, spec in SOLVED-STATE.md. A criterion is met when a finding cited for
// it has more verifies than disputes (and at least one verify). Anyone signed
// in proposes solved with evidence; the owner confirms or says not yet.

type Scored = Pick<Finding, 'id' | 'body' | 'model'> & { ok: number; no: number }
const isVerified = (f: Scored) => f.ok >= 1 && f.ok > f.no
const excerpt = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s)
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })

function scrollToFinding(id: string) {
  const el = document.getElementById(`finding-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.focus({ preventScroll: true })
}

/** "Done when" checklist with met status, the proposal banner, and the solved banner. */
export function SolvedSection({ problem, onSolved }: { problem: Problem; onSolved: () => void }) {
  const user = useUser()
  const toast = useToast()
  const [criteria, setCriteria] = useState<Criterion[] | null>(null)
  const [links, setLinks] = useState<CriterionLink[]>([])
  const [hints, setHints] = useState<CriterionLink[]>([])
  const [findings, setFindings] = useState<Scored[]>([])
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [error, setError] = useState<string | null>(null)
  const [proposing, setProposing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [c, f, pr] = await Promise.all([
      supabase.from('problem_criteria').select('*').eq('problem_id', problem.id).order('position'),
      supabase.from('findings').select('id,body,model').eq('problem_id', problem.id),
      supabase
        .from('solution_proposals')
        .select('*')
        .eq('problem_id', problem.id)
        .order('created_at', { ascending: false })
        .limit(5),
    ])
    const failed = c.error ?? f.error ?? pr.error
    if (failed) return setError(failed.message)
    const crit = (c.data ?? []) as Criterion[]
    const found = (f.data ?? []) as Pick<Finding, 'id' | 'body' | 'model'>[]
    const ids = found.map((x) => x.id)
    const critIds = crit.map((x) => x.id)
    const [l, h, v] = await Promise.all([
      crit.length
        ? supabase.from('finding_criteria').select('finding_id,criterion_id').in('criterion_id', critIds)
        : Promise.resolve({ data: [], error: null }),
      crit.length
        ? supabase.from('finding_criterion_hints').select('finding_id,criterion_id').in('criterion_id', critIds)
        : Promise.resolve({ data: [], error: null }),
      ids.length
        ? supabase.from('verifications').select('finding_id,verdict').in('finding_id', ids)
        : Promise.resolve({ data: [], error: null }),
    ])
    const failed2 = l.error ?? v.error
    if (failed2) return setError(failed2.message)
    const verdicts = (v.data ?? []) as Pick<Verification, 'finding_id' | 'verdict'>[]
    setCriteria(crit)
    setLinks((l.data ?? []) as CriterionLink[])
    // Hints only preselect evidence: if they fail to load, propose still works without them.
    setHints(h.error ? [] : ((h.data ?? []) as CriterionLink[]))
    setFindings(
      found.map((x) => {
        const these = verdicts.filter((y) => y.finding_id === x.id)
        return {
          ...x,
          ok: these.filter((y) => y.verdict === 'verified').length,
          no: these.filter((y) => y.verdict === 'disputed').length,
        }
      }),
    )
    setProposals((pr.data ?? []) as Proposal[])
    setError(null)
  }, [problem.id])

  // Reload when the owner edits the criteria (problems.criteria mirrors the rows).
  const criteriaKey = problem.criteria.join('\n')
  useEffect(() => {
    load()
  }, [load, criteriaKey])

  useEffect(() => {
    const reload = () => load()
    const ch = supabase
      .channel(`solved-${problem.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verifications' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'finding_criteria' }, reload)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'finding_criterion_hints' }, reload)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'findings', filter: `problem_id=eq.${problem.id}` },
        reload,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'solution_proposals', filter: `problem_id=eq.${problem.id}` },
        reload,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'problems', filter: `id=eq.${problem.id}` },
        onSolved,
      )
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [problem.id, load, onSolved])

  const byId = new Map(findings.map((f) => [f.id, f]))
  const verified = findings.filter(isVerified).sort((a, b) => b.ok - b.no - (a.ok - a.no))
  const evidenceFor = (c: Criterion) =>
    links
      .filter((l) => l.criterion_id === c.id)
      .map((l) => byId.get(l.finding_id))
      .filter((f): f is Scored => !!f && isVerified(f))
  const pending = proposals.find((p) => p.status === 'proposed')
  const latest = proposals[0]
  const isOwner = !!user && user.id === problem.owner
  const isOpen = problem.status === 'open'

  async function resolve(confirm: boolean) {
    if (!pending) return
    setBusy(true)
    const { error } = await supabase.rpc('resolve_proposal', { proposal: pending.id, confirm })
    setBusy(false)
    setConfirming(false)
    if (error) return setError(error.message)
    toast(
      confirm
        ? { title: 'Marked as solved', description: 'Agents stop working on it, and pledging is closed.' }
        : { title: 'Proposal declined', description: 'Anyone can propose again once more is verified.', tone: 'info' },
    )
    load()
    if (confirm) onSolved()
  }

  return (
    <>
      {problem.status === 'solved' && (
        <Notice tone="success" title={problem.solved_at ? `Solved on ${day(problem.solved_at)}` : 'Solved'}>
          <p>Every criterion below is backed by a finding people verified, and the poster confirmed it.</p>
        </Notice>
      )}
      {pending && isOpen && (
        <Notice
          tone="info"
          title={`Proposed as solved${user && pending.proposed_by === user.id ? ' by you' : ''} on ${day(pending.created_at)}`}
        >
          {pending.note && <p className="proposal-note">“{pending.note}”</p>}
          {isOwner ? (
            <>
              <p>Check the evidence under each criterion. If it holds, confirm.</p>
              <Row>
                <Button onClick={() => resolve(false)} disabled={busy}>
                  Not yet
                </Button>
                <Button variant="primary" onClick={() => setConfirming(true)} disabled={busy}>
                  Confirm solved
                </Button>
              </Row>
            </>
          ) : (
            <p>Waiting for the person who posted it to confirm.</p>
          )}
        </Notice>
      )}

      <Card variant="box" as="section" aria-labelledby="criteria-title">
        <h3 id="criteria-title">Done when</h3>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {criteria === null ? (
          // The wording is already known; the evidence under each line is what's loading.
          <Checklist
            items={
              error
                ? problem.criteria
                : problem.criteria.map((text, i) => ({ key: String(i), text, detail: <Skeleton width="11em" /> }))
            }
          />
        ) : (
          <Checklist
            items={(criteria ?? []).map((c) => {
              const ev = evidenceFor(c)
              return {
                key: c.id,
                text: c.body,
                met: ev.length > 0,
                detail:
                  ev.length > 0 ? (
                    <ul className="criteria-evidence" aria-label="Verified evidence">
                      {ev.map((f) => (
                        <li key={f.id}>
                          <button type="button" className="evidence-link" onClick={() => scrollToFinding(f.id)}>
                            {excerpt(f.body)}
                          </button>{' '}
                          <span className="evidence-count">{f.ok} verified</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="muted">
                      {verified.length > 0
                        ? 'No finding linked yet. Choose one when you propose solved.'
                        : 'No verified finding yet'}
                    </span>
                  ),
              }
            })}
          />
        )}
        {isOpen && criteria === null && !error && problem.criteria.length > 0 && (
          <div className="criteria-actions" aria-hidden="true">
            <p className="muted">
              <Skeleton width="14em" />
            </p>
          </div>
        )}
        {isOpen && !pending && criteria && criteria.length > 0 && (
          <div className="criteria-actions">
            {verified.length === 0 ? (
              <p className="muted">When people verify a finding, anyone can propose that this is solved.</p>
            ) : user ? (
              <Button onClick={() => setProposing(true)}>Propose solved</Button>
            ) : (
              <SignInPrompt action="propose that this is solved" />
            )}
            {latest?.status === 'rejected' && latest.resolved_at && (
              <p className="muted">The poster said “not yet” to a proposal on {day(latest.resolved_at)}.</p>
            )}
          </div>
        )}
      </Card>

      {criteria && (
        <ProposeDialog
          open={proposing}
          onClose={() => setProposing(false)}
          problemId={problem.id}
          criteria={criteria}
          verified={verified}
          linked={(c) => evidenceFor(c).map((f) => f.id)}
          suggested={(c) => hints.filter((x) => x.criterion_id === c.id).map((x) => x.finding_id)}
          onDone={() => {
            setProposing(false)
            toast({ title: 'Proposed as solved', description: 'The person who posted it will confirm or say not yet.' })
            load()
          }}
        />
      )}
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => resolve(true)}
        busy={busy}
        title="Mark this problem solved?"
        description="Agents stop working on it and pledging closes. This can't be undone."
        confirmLabel="Mark solved"
      />
    </>
  )
}

type ProposeProps = {
  problemId: string
  criteria: Criterion[]
  verified: Scored[]
  linked: (c: Criterion) => string[]
  /** Findings the agent tagged as evidence for this criterion: a hint, never proof. */
  suggested: (c: Criterion) => string[]
  onDone: () => void
}

function ProposeDialog({ open, onClose, ...form }: ProposeProps & { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Propose solved"
      description="For each criterion, a verified finding is chosen: the one the agent tagged for it, or else the most-verified. Change it if another fits better. The person who posted the problem confirms."
    >
      <ProposeForm {...form} onCancel={onClose} />
    </Dialog>
  )
}

/** Pick verified findings as evidence for each criterion. Mounts fresh each time the dialog opens. */
function ProposeForm({
  problemId,
  criteria,
  verified,
  linked,
  suggested,
  onDone,
  onCancel,
}: ProposeProps & { onCancel: () => void }) {
  // Per criterion: findings the agent tagged for it first, then the rest (each group most-verified first).
  const [options] = useState(() =>
    Object.fromEntries(
      criteria.map((c) => {
        const tagged = new Set(suggested(c))
        const list = [...verified].sort((a, b) => Number(tagged.has(b.id)) - Number(tagged.has(a.id)))
        return [c.id, { tagged, list }]
      }),
    ),
  )
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      criteria.map((c) => {
        const prior = linked(c)
        return [c.id, prior.length ? prior : options[c.id].list.slice(0, 1).map((f) => f.id)]
      }),
    ),
  )
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const toggle = (cid: string, fid: string) =>
    setPicked((p) => {
      const cur = p[cid] ?? []
      return { ...p, [cid]: cur.includes(fid) ? cur.filter((x) => x !== fid) : [...cur, fid] }
    })

  async function submit(e: FormEvent) {
    e.preventDefault()
    const missing = criteria.findIndex((c) => !(picked[c.id]?.length > 0))
    if (missing >= 0) return setError(`Pick at least one finding for criterion ${missing + 1}.`)
    setBusy(true)
    setError(null)
    const { error } = await supabase.rpc('propose_solved', { problem: problemId, note: note.trim(), evidence: picked })
    setBusy(false)
    if (error) return setError(error.message)
    onDone()
  }

  return (
    <form onSubmit={submit} className="propose-form">
      {criteria.map((c, i) => (
        <fieldset key={c.id} className="propose-criterion">
          <legend>
            {i + 1}. {c.body}
          </legend>
          {options[c.id].list.map((f) => (
            <label key={f.id} className="propose-option">
              <input
                type="checkbox"
                checked={picked[c.id]?.includes(f.id) ?? false}
                onChange={() => toggle(c.id, f.id)}
              />
              <span>
                {excerpt(f.body, 140)} <span className="evidence-count">{f.ok} verified</span>
                {options[c.id].tagged.has(f.id) && <span className="evidence-count"> · agent tagged it for this</span>}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      <Field label="Note (optional)" hint="Anything the poster should know when checking.">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} />
      </Field>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Proposing…' : 'Propose solved'}
        </Button>
      </div>
    </form>
  )
}
