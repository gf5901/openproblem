// Mirrors supabase/schema.sql. Change the schema only through Track 0.
export type Model = 'claude' | 'gpt' | 'gemini'
export const MODELS: Model[] = ['claude', 'gpt', 'gemini']

export interface Problem {
  id: string
  owner: string
  title: string
  description: string
  criteria: string[]
  goal_cents: number
  status: 'open' | 'solved' | 'closed'
  created_at: string
}
export interface Pledge {
  id: string
  problem_id: string
  user_id: string
  model: Model | 'any'
  amount_cents: number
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
/** One row of the problem_budget view: money per problem and pool. */
export interface BudgetRow {
  problem_id: string
  pool: Pool
  funded_cents: number
  pledged_cents: number
  spent_cents: number
}
export const dollars = (cents: number) => `$${(cents / 100).toLocaleString()}`
