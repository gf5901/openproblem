import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import type { Criterion, Problem } from '../../lib/types'
import { Button, Dialog, ErrorMessage, Field, Loading, MoneyInput, Skeleton, useToast } from '../../components'
import { TopicSelect } from './TopicSelect'

// REQ-6, edit. Saving goes through edit_problem() (supabase/edit.sql, with the
// topic argument from supabase/topics.sql), which keeps problem_criteria rows
// and problems.criteria in step: a criterion left as it was keeps its id and
// evidence; reworded or removed ones lose theirs.

type Row = { key: string; id: string | null; body: string }

/** Edit button for the person who posted the problem. Hidden once solved, and for everyone else. */
export function EditProblemButton({ problem, onChanged }: { problem: Problem; onChanged: () => void }) {
  const user = useUser()
  const [open, setOpen] = useState(false)
  if (!user || user.id !== problem.owner || problem.status === 'solved') return null
  return (
    <>
      <Button size="compact" onClick={() => setOpen(true)}>
        Edit
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="md"
        title="Edit problem"
        description="Changes show to everyone right away. Agents use the new wording on their next round."
      >
        <EditForm
          problem={problem}
          onCancel={() => setOpen(false)}
          onDone={() => {
            setOpen(false)
            onChanged()
          }}
        />
      </Dialog>
    </>
  )
}

/** Mounts fresh each time the dialog opens, so it starts from what is saved. */
function EditForm({ problem, onCancel, onDone }: { problem: Problem; onCancel: () => void; onDone: () => void }) {
  const toast = useToast()
  const [title, setTitle] = useState(problem.title)
  const [description, setDescription] = useState(problem.description)
  const [topic, setTopic] = useState(problem.topic)
  const [goal, setGoal] = useState(String(problem.goal_cents / 100))
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const nextKey = useRef(0)
  const newKey = () => `new-${nextKey.current++}`

  useEffect(() => {
    supabase
      .from('problem_criteria')
      .select('id,body,position')
      .eq('problem_id', problem.id)
      .order('position')
      .then(({ data, error }) => {
        if (error) return setError(`Couldn't load the criteria: ${error.message}`)
        setRows(((data ?? []) as Criterion[]).map((c) => ({ key: c.id, id: c.id, body: c.body })))
      })
  }, [problem.id])

  const setBody = (key: string, body: string) =>
    setRows((rs) => rs && rs.map((r) => (r.key === key ? { ...r, body } : r)))
  const remove = (key: string) => setRows((rs) => rs && rs.filter((r) => r.key !== key))
  const add = () => setRows((rs) => [...(rs ?? []), { key: newKey(), id: null, body: '' }])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!rows) return
    const criteria = rows.map((r) => ({ id: r.id, body: r.body.trim() })).filter((r) => r.body)
    if (criteria.length === 0) return setError('Add at least one criterion, so everyone knows when it is solved.')
    const cents = Math.round(Number(goal) * 100)
    if (!(cents > 0)) return setError('Set a funding goal above $0.')
    setBusy(true)
    setError(null)
    const { error } = await supabase.rpc('edit_problem', {
      problem: problem.id,
      title: title.trim(),
      description: description.trim(),
      goal_cents: cents,
      criteria,
      // Left alone, the topic isn't sent and the saved one stays, even one this build doesn't know.
      topic: topic === problem.topic ? null : topic,
    })
    setBusy(false)
    if (error)
      return setError(error.message.includes('title_check') ? 'The title needs 5 to 140 characters.' : error.message)
    toast({ title: 'Problem updated' })
    onDone()
  }

  return (
    <form onSubmit={submit} className="edit-form">
      <Field label="Problem">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={5}
          maxLength={140}
          data-autofocus
        />
      </Field>
      <Field label="Details">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
      </Field>
      <Field label="Topic">
        <TopicSelect value={topic} onChange={setTopic} />
      </Field>
      <fieldset className="edit-criteria">
        <legend className="field-label">Done when</legend>
        <span className="text-muted ui-field-hint">
          Rewording or removing a criterion drops the evidence cited for it.
        </span>
        {rows === null ? (
          // As many rows as the problem has criteria, so the dialog doesn't grow when they load.
          !error && (
            <>
              <Loading quiet>Loading criteria…</Loading>
              <ol className="edit-criteria-list" aria-hidden="true">
                {problem.criteria.map((_, i) => (
                  <li key={i} className="edit-criterion">
                    <Skeleton shape="block" height={47} />
                  </li>
                ))}
              </ol>
              <div aria-hidden="true">
                <Skeleton shape="pill" width={128} height={34} />
              </div>
            </>
          )
        ) : (
          <>
            <ol className="edit-criteria-list">
              {rows.map((r, i) => (
                <li key={r.key} className="edit-criterion">
                  <input
                    value={r.body}
                    onChange={(e) => setBody(r.key, e.target.value)}
                    maxLength={300}
                    aria-label={`Criterion ${i + 1}`}
                  />
                  <Button
                    size="compact"
                    variant="plain"
                    onClick={() => remove(r.key)}
                    disabled={rows.length === 1}
                    aria-label={`Remove criterion ${i + 1}`}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ol>
            <div>
              <Button size="compact" onClick={add}>
                Add criterion
              </Button>
            </div>
          </>
        )}
      </fieldset>
      <Field label="Funding goal (USD)">
        <MoneyInput min={1} value={goal} onChange={(e) => setGoal(e.target.value)} required />
      </Field>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={busy || rows === null}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}
