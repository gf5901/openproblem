import type { ReactNode } from 'react'
import type { Model, Problem } from '../lib/types'
import { MODEL_LABEL, type PledgeModel } from './models'

type Tone = Problem['status'] | PledgeModel | 'person'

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
