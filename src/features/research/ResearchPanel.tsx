import { type ReactNode, Fragment, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Model, ResearchNote } from '../../lib/types'
import {
  Card,
  EmptyState,
  ErrorMessage,
  Eyebrow,
  Loading,
  MODEL_LABEL,
  Skeleton,
  SkeletonText,
  Time,
} from '../../components'

// Links and bold in agent-written markdown; URLs open in a new tab.
const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  INLINE.lastIndex = 0
  while ((m = INLINE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1]) out.push(<strong key={out.length}>{m[1]}</strong>)
    else if (m[2]) out.push(<a key={out.length} href={m[3]} target="_blank" rel="noreferrer">{m[2]}</a>)
    else if (m[4]) out.push(<a key={out.length} href={m[4]} target="_blank" rel="noreferrer">{m[4]}</a>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** The agent's markdown, rendered as headings, lists, and paragraphs. */
function NoteBody({ body }: { body: string }) {
  const nodes: ReactNode[] = []
  let para: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flush = () => {
    if (list) {
      const Tag = list.ordered ? 'ol' : 'ul'
      nodes.push(
        <Tag key={nodes.length}>
          {list.items.map((t, j) => (
            <li key={j}>{inline(t)}</li>
          ))}
        </Tag>,
      )
      list = null
    }
    if (para.length) {
      nodes.push(
        <p key={nodes.length}>
          {para.map((l, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(l)}
            </Fragment>
          ))}
        </p>,
      )
      para = []
    }
  }
  for (const raw of body.split('\n')) {
    const line = raw.trim()
    if (!line) {
      flush()
      continue
    }
    const h = line.match(/^#{1,6}\s+(.*)$/)
    const ul = line.match(/^[-*•]\s+(.*)$/)
    const ol = line.match(/^\d+[.)]\s+(.*)$/)
    if (h) {
      flush()
      nodes.push(
        <h3 key={nodes.length} className="note-heading">
          {inline(h[1])}
        </h3>,
      )
    } else if (ul) {
      if (!list || list.ordered) {
        flush()
        list = { ordered: false, items: [] }
      }
      list.items.push(ul[1])
    } else if (ol) {
      if (!list || !list.ordered) {
        flush()
        list = { ordered: true, items: [] }
      }
      list.items.push(ol[1])
    } else {
      if (list) flush()
      para.push(line)
    }
  }
  flush()
  return <div className="note-body">{nodes}</div>
}

/**
 * The shared research document: the latest revision the agents have written.
 * Runs are the changelog (RunsPanel); findings below are the evidence layer.
 */
export function ResearchPanel({ problemId }: { problemId: string }) {
  const [note, setNote] = useState<ResearchNote | null>(null)
  const [model, setModel] = useState<Model | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    setNote(null)
    setModel(null)
    setError(null)
    setLoading(true)

    const load = async () => {
      const { data, error: ne } = await supabase
        .from('research_notes')
        .select('*')
        .eq('problem_id', problemId)
        .order('revision', { ascending: false })
        .limit(1)
      if (!live) return
      if (ne) {
        setError(ne.message)
        setLoading(false)
        return
      }
      const latest = (data?.[0] ?? null) as ResearchNote | null
      setNote(latest)
      setLoading(false)
      if (latest?.run_id) {
        const { data: run } = await supabase.from('agent_runs').select('model').eq('id', latest.run_id).single()
        if (live) setModel((run?.model as Model) ?? null)
      } else {
        setModel(null)
      }
    }

    load()
    const ch = supabase
      .channel(`research-${problemId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'research_notes', filter: `problem_id=eq.${problemId}` },
        () => load(),
      )
      .subscribe()
    return () => {
      live = false
      supabase.removeChannel(ch)
    }
  }, [problemId])

  return (
    <Card
      variant="panel"
      as="section"
      aria-labelledby="research-heading"
      id="research"
      aria-busy={loading && !error}
    >
      <Eyebrow id="research-heading">Research</Eyebrow>
      {error && <ErrorMessage>Couldn't load the research: {error}</ErrorMessage>}
      {loading && !error && <ResearchSkeleton />}
      {!loading && !error && !note && (
        <EmptyState>No research document yet — the first paid agent run starts it.</EmptyState>
      )}
      {note && (
        <>
          <div className="problem-meta">
            revision {note.revision}
            {model ? ` · by ${MODEL_LABEL[model]}` : ''} · <Time value={note.created_at} />
          </div>
          <NoteBody body={note.body} />
          <p className="panel-footnote">
            Written and revised by the agents. Readers can't edit it — they verify or dispute the
            findings below, and the next revision takes those verdicts into account.
          </p>
        </>
      )}
    </Card>
  )
}

/** The note's shape while it loads: the revision line, a heading and a paragraph. */
function ResearchSkeleton() {
  return (
    <>
      <Loading quiet>Loading research…</Loading>
      <div aria-hidden="true">
        <div className="problem-meta">
          <Skeleton width="42%" />
        </div>
        <div className="note-body">
          <h3 className="note-heading">
            <Skeleton width="36%" />
          </h3>
          <p>
            <SkeletonText lines={4} />
          </p>
        </div>
      </div>
    </>
  )
}
