import type { ReactNode } from 'react'
import { type AgentRun, type Model, type Problem, topicLabel } from '../lib/types'
import { MODEL_LABEL, type PledgeModel } from './models'

type Tone = Problem['status'] | AgentRun['status'] | PledgeModel | 'person' | 'unverified' | 'topic'

export function Badge({ tone, title, children }: { tone: Tone; title?: string; children: ReactNode }) {
  return (
    <span className={`pill pill--${tone}`} title={title}>
      {children}
    </span>
  )
}

const STATUS_LABEL: Record<Problem['status'], string> = { open: 'Open', solved: 'Solved', closed: 'Closed' }

export function StatusBadge({ status }: { status: Problem['status'] }) {
  return (
    <Badge tone={status} title={`Status: ${STATUS_LABEL[status]}`}>
      {STATUS_LABEL[status]}
    </Badge>
  )
}

/** A problem's topic. With `href` it is a link, e.g. to the index filtered by that topic. */
export function TopicBadge({ topic, href }: { topic: Problem['topic']; href?: string }) {
  const label = topicLabel(topic)
  if (!href) return <Badge tone="topic">{label}</Badge>
  return (
    <a href={href} className="pill pill--topic" title={`More problems in ${label}`}>
      {label}
    </a>
  )
}

/** Who wrote a finding: a model, or a person when model is null. */
export function AuthorBadge({ model }: { model: Model | null }) {
  return model ? (
    <Badge tone={model} title={`Written by ${MODEL_LABEL[model]}`}>
      {MODEL_LABEL[model]}
    </Badge>
  ) : (
    <Badge tone="person" title="Written by a person">
      Person
    </Badge>
  )
}

/** Marks an agent finding no person has given a verdict on yet. */
export function UnverifiedBadge() {
  return (
    <Badge tone="unverified" title="Agent output no one has verified or disputed yet">
      Unverified
    </Badge>
  )
}

const RUN_LABEL: Record<AgentRun['status'], string> = { running: 'Running', done: 'Done', failed: 'Failed' }

export function RunStatusBadge({ status }: { status: AgentRun['status'] }) {
  return (
    <Badge tone={status} title={`Run status: ${RUN_LABEL[status]}`}>
      {RUN_LABEL[status]}
    </Badge>
  )
}
