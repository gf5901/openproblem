// Mirrors supabase/schema.sql. Change the schema only through Track 0.
export type Model = 'claude' | 'gpt' | 'gemini'
export const MODELS: Model[] = ['claude', 'gpt', 'gemini']

// Mirrors supabase/topics.sql: one topic per problem, from this fixed list.
export const TOPICS = [
  { value: 'math', label: 'Mathematics' },
  { value: 'physics', label: 'Physics and space' },
  { value: 'life', label: 'Biology and medicine' },
  { value: 'chemistry', label: 'Chemistry and materials' },
  { value: 'earth', label: 'Earth and climate' },
  { value: 'computing', label: 'Computing and AI' },
  { value: 'society', label: 'Society and economics' },
  { value: 'other', label: 'Other' },
] as const
export type Topic = (typeof TOPICS)[number]['value']
export const isTopic = (value: unknown): value is Topic => TOPICS.some((t) => t.value === value)
/**
 * Use on every problem read from the database. A topic this build doesn't know
 * (added to the database after it was built) counts as "other" everywhere:
 * label, filter and edit form then agree.
 */
export const toTopic = (value: unknown): Topic => (isTopic(value) ? value : 'other')
export const topicLabel = (topic: Topic) => TOPICS.find((t) => t.value === topic)!.label

export interface Problem {
  id: string
  owner: string | null // null once the poster deletes their account
  title: string
  description: string
  topic: Topic
  criteria: string[]
  goal_cents: number
  status: 'open' | 'solved' | 'closed'
  created_at: string
  solved_at: string | null
  solved_by: string | null
}
export interface Pledge {
  id: string
  problem_id: string
  user_id: string | null // null once the backer deletes their account
  model: Model | 'any'
  amount_cents: number
  refunded_cents?: number // set by Stripe refunds; status is 'refunded' once all of it is
  status: 'recorded' | 'paid' | 'refunded'
  payment_ref: string | null
  created_at: string
}
export interface Finding {
  id: string
  problem_id: string
  author: string | null
  model: Model | null
  body: string
  sources: string[]
  created_at: string
}
export interface Verification {
  finding_id: string
  user_id: string
  verdict: 'verified' | 'disputed'
}
// Mirrors supabase/solved.sql (REQ-2).
export interface Criterion {
  id: string
  problem_id: string
  body: string
  position: number
}
/** A finding cited as evidence for a criterion, when someone proposed solved.
 *  Same shape in finding_criterion_hints: criteria the agent tagged a finding with (a hint only). */
export interface CriterionLink {
  finding_id: string
  criterion_id: string
}
export interface Proposal {
  id: string
  problem_id: string
  proposed_by: string | null
  note: string
  status: 'proposed' | 'confirmed' | 'rejected'
  created_at: string
  resolved_at: string | null
}
// Mirrors supabase/ledger.sql (Track 7).
export type Pool = Model | 'any'
export interface AgentRun {
  id: string
  problem_id: string
  model: Model
  pool: Pool
  status: 'running' | 'done' | 'failed'
  input_tokens: number
  output_tokens: number
  cost_cents: number
  findings_added: number
  summary: string | null
  error: string | null
  started_at: string
  finished_at: string | null
}
// Mirrors supabase/research.sql: one revision of a problem's shared research
// document. Every agent run writes the next revision; the latest is current.
export interface ResearchNote {
  id: string
  problem_id: string
  run_id: string | null
  revision: number
  body: string
  created_at: string
}
/** One row of the problem_budget view: money per problem and pool. */
export interface BudgetRow {
  problem_id: string
  pool: Pool
  funded_cents: number
  pledged_cents: number
  spent_cents: number
}
export const dollars = (cents: number) => `$${(cents / 100).toLocaleString()}`
