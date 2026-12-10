import { useEffect, useState } from 'react'
import heroVice from '../../assets/hero-vice.jpg'
import { replaceQuery, useQuery } from '../../lib/route'
import { supabase } from '../../lib/supabase'
import { dollars, isTopic, type Problem, TOPICS, type Topic, topicLabel, toTopic } from '../../lib/types'
import {
  Button,
  CardList,
  ChipGroup,
  EmptyState,
  ErrorMessage,
  LinkCard,
  Loading,
  ProgressBar,
  SearchInput,
  SegmentedControl,
  type SegmentOption,
  Select,
  type SelectOption,
  Skeleton,
  SkeletonCard,
  StatusBadge,
  TopicBadge,
} from '../../components'

type Row = Problem & { raised: number; backers: number; findings: number; text: string }

// Filters live in the address (#/?status=solved&topic=math&sort=funded&q=ramsey),
// so a filtered list can be shared and is still there after Back. Defaults are left out.
type Status = Problem['status'] | 'all'
const STATUSES: SegmentOption<Status>[] = [
  { value: 'open', label: 'Open' },
  { value: 'solved', label: 'Solved' },
  { value: 'closed', label: 'Closed' },
  { value: 'all', label: 'All' },
]
const HEADING: Record<Status, string> = {
  open: 'Open problems',
  solved: 'Solved problems',
  closed: 'Closed problems',
  all: 'All problems',
}
const NONE_YET: Record<Status, string> = {
  open: 'No open problems right now.',
  solved: 'No problem has been solved yet.',
  closed: 'No closed problems.',
  all: 'No problems yet.',
}

type Sort = 'newest' | 'funded' | 'findings'
const SORTS: SelectOption<Sort>[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'funded', label: 'Most funded' },
  { value: 'findings', label: 'Most findings' },
]
// Rows arrive newest first and sorting is stable, so ties stay newest first.
const ORDER: Record<Sort, (a: Row, b: Row) => number> = {
  newest: () => 0,
  funded: (a, b) => b.raised - a.raised,
  findings: (a, b) => b.findings - a.findings,
}

const pick = <T extends string>(options: { value: T }[], value: string | null, fallback: T): T =>
  options.find((o) => o.value === value)?.value ?? fallback
/** Lower case with accents dropped, so "erdos" finds "Erdős". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
const setParam = (key: string, value: string) =>
  replaceQuery((params) => (value ? params.set(key, value) : params.delete(key)))

/** The list while it loads: cards laid out like the real ones, so the page doesn't jump when they arrive. */
function ProblemListSkeleton() {
  return (
    <div aria-busy="true">
      <Loading quiet>Loading problems…</Loading>
      <CardList>
        {/* Titles usually run to two lines, so each card holds room for two. */}
        {[
          ['94%', '42%'],
          ['88%', '24%'],
          ['97%', '58%'],
        ].map(([first, second]) => (
          <li key={first}>
            <SkeletonCard>
              <div className="ledger-row">
                <div className="ledger-main">
                  <span className="problem-card-title">
                    <Skeleton width={first} />
                    <Skeleton width={second} />
                  </span>
                  <div className="ledger-sub">
                    <Skeleton shape="pill" width={58} height={22} />
                    <Skeleton shape="pill" width={96} height={22} />
                    <span className="ledger-backers">
                      <Skeleton width="8em" />
                    </span>
                  </div>
                </div>
                <div className="ledger-funding">
                  <div className="ledger-figures">
                    <strong>
                      <Skeleton width="2.6em" />
                    </strong>
                    <span>
                      <Skeleton width="4.5em" />
                    </span>
                  </div>
                  <Skeleton shape="pill" height={8} />
                </div>
              </div>
            </SkeletonCard>
          </li>
        ))}
      </CardList>
    </div>
  )
}

export function ProblemList() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const params = new URLSearchParams(useQuery())
  const status = pick(STATUSES, params.get('status'), 'open')
  const sort = pick(SORTS, params.get('sort'), 'newest')
  const topicParam = params.get('topic')
  const topic: Topic | 'all' = isTopic(topicParam) ? topicParam : 'all'
  const q = params.get('q') ?? ''

  // The list answers each keystroke; the address catches up once typing pauses,
  // or just before a click acts: a link then leaves from an address that has
  // the search (so Back returns to it), and the logo clears it.
  // When the address changes on its own (Back, the logo), the box follows it.
  const [text, setText] = useState(q)
  const [seenQ, setSeenQ] = useState(q)
  if (q !== seenQ) {
    setSeenQ(q)
    if (q !== text.trim()) setText(q)
  }
  useEffect(() => {
    if (text.trim() === q) return
    const save = () => setParam('q', text.trim())
    const t = setTimeout(save, 300)
    addEventListener('click', save, true)
    return () => {
      clearTimeout(t)
      removeEventListener('click', save, true)
    }
  }, [text, q])

  useEffect(() => {
    ;(async () => {
      const [p, t] = await Promise.all([
        supabase.from('problems').select('*, findings(count)').order('created_at', { ascending: false }),
        supabase.from('problem_totals').select('*'),
      ])
      if (p.error || t.error) return setError((p.error ?? t.error)!.message)
      const totals = new Map(t.data.map((x) => [x.problem_id, x]))
      setRows(
        (p.data as (Problem & { findings: { count: number }[] })[]).map((x) => {
          const topic = toTopic(x.topic)
          return {
            ...x,
            topic,
            raised: Number(totals.get(x.id)?.raised_cents ?? 0),
            backers: Number(totals.get(x.id)?.backers ?? 0),
            findings: x.findings[0]?.count ?? 0,
            text: fold([x.title, x.description, ...x.criteria, topicLabel(topic)].join(' ')),
          }
        }),
      )
    })()
  }, [])

  const words = fold(text).split(/\s+/).filter(Boolean)
  const all = rows ?? []
  const matching = all.filter((r) => words.every((w) => r.text.includes(w)))
  // Matches the status and the search; the topic chips count within these.
  const found = matching.filter((r) => status === 'all' || r.status === status)
  const shown = found.filter((r) => topic === 'all' || r.topic === topic).sort(ORDER[sort])
  const elsewhere = matching.filter((r) => topic === 'all' || r.topic === topic).length

  // Offer only topics that have problems, and only when that leaves a choice to make.
  const topics = TOPICS.filter((t) => t.value === topic || all.some((r) => r.topic === t.value))
  const topicOptions: SegmentOption<Topic | 'all'>[] = [
    { value: 'all', label: 'All topics', count: found.length },
    ...topics.map((t) => ({ ...t, count: found.filter((r) => r.topic === t.value).length })),
  ]
  const filtered = words.length > 0 || topic !== 'all'
  function clearFilters() {
    setText('')
    replaceQuery((params) => {
      params.delete('q')
      params.delete('topic')
    })
  }
  const noMatch = `No ${status === 'all' ? '' : `${status} `}problems${topic === 'all' ? '' : ` in ${topicLabel(topic)}`}${
    words.length ? ` match “${text.trim()}”` : ''
  }.`

  return (
    <section>
      <header className="masthead">
        <div className="masthead-grid">
          <h1>Fund agents to solve open problems</h1>
          <div className="masthead-aside">
            <p>
              Post a problem with verifiable completion criteria. Anyone can back it. Every finding is published in the
              open so nobody pays to solve the same thing twice.
            </p>
            <a href="#/new" className="masthead-cta">
              Post a problem
            </a>
          </div>
        </div>
        <figure className="horizon-strip">
          <img src={heroVice} alt="" aria-hidden="true" />
        </figure>
      </header>

      <div className="index-bar">
        <h2 className="index-heading">{HEADING[status]}</h2>
        {rows && (
          <span className="index-count" role="status">
            {plural(shown.length, 'problem')}
          </span>
        )}
      </div>

      {/* Shown while the list loads too, so the cards don't drop when it arrives. Hidden only when there is nothing to filter. */}
      {(rows ? all.length > 0 : !error) && (
        <div className="index-tools">
          <SearchInput label="Search problems" placeholder="Search problems" value={text} onChange={setText} />
          <SegmentedControl
            label="Status"
            options={STATUSES}
            value={status}
            onChange={(v) => setParam('status', v === 'open' ? '' : v)}
          />
          <Select
            aria-label="Sort problems"
            className="index-sort"
            options={SORTS}
            value={sort}
            onChange={(v) => setParam('sort', v === 'newest' ? '' : v)}
          />
          {!rows ? (
            // Which topics to offer isn't known until the list is in.
            <div className="ui-chips" aria-hidden="true">
              {[98, 124, 86, 108].map((width) => (
                <Skeleton key={width} shape="pill" width={width} height={32} />
              ))}
            </div>
          ) : (
            topics.length > 1 && (
              <ChipGroup
                label="Topic"
                options={topicOptions}
                value={topic}
                onChange={(v) => setParam('topic', v === 'all' ? '' : v)}
              />
            )
          )}
        </div>
      )}

      {/* Tall enough that a shorter list doesn't pull the toolbar away from where it is being used. */}
      <div className="index-results">
        {error ? (
          <ErrorMessage>Couldn't load problems: {error}</ErrorMessage>
        ) : !rows ? (
          <ProblemListSkeleton />
        ) : rows.length === 0 ? (
          <EmptyState>
            No problems yet. <a href="#/new">Post the first one.</a>
          </EmptyState>
        ) : shown.length === 0 ? (
          <EmptyState>
            {!filtered ? (
              <p>
                {NONE_YET[status]} {status === 'open' && <a href="#/new">Post one.</a>}
              </p>
            ) : (
              <>
                <p>{noMatch}</p>
                {elsewhere > 0 ? (
                  <Button size="compact" onClick={() => setParam('status', 'all')}>
                    Look in all statuses ({elsewhere})
                  </Button>
                ) : (
                  <Button size="compact" onClick={clearFilters}>
                    {words.length === 0
                      ? 'Show all topics'
                      : topic === 'all'
                        ? 'Clear search'
                        : 'Clear search and topic'}
                  </Button>
                )}
              </>
            )}
          </EmptyState>
        ) : (
          <CardList label="Problems">
            {shown.map((r) => (
              <li key={r.id}>
                <LinkCard href={`#/p/${r.id}`}>
                  <div className="ledger-row">
                    <div className="ledger-main">
                      <span className="problem-card-title">{r.title}</span>
                      <div className="ledger-sub">
                        <StatusBadge status={r.status} />
                        <TopicBadge topic={r.topic} />
                        <span className="ledger-backers">
                          {plural(r.backers, 'backer')} · {plural(r.findings, 'finding')}
                        </span>
                      </div>
                    </div>
                    <div className="ledger-funding">
                      <div className="ledger-figures">
                        <strong>{dollars(r.raised)}</strong>
                        <span>of {dollars(r.goal_cents)}</span>
                      </div>
                      <ProgressBar value={r.raised} max={r.goal_cents} label="Funding raised toward the goal" />
                    </div>
                  </div>
                </LinkCard>
              </li>
            ))}
          </CardList>
        )}
      </div>
    </section>
  )
}
