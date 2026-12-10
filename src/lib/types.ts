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
export const dollars = (cents: number) => `$${(cents / 100).toLocaleString()}`
