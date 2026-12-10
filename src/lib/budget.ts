import type { BudgetRow, Pool } from './types'

/** Pools an agent can spend today. "Any" money is spent by whichever agent runs. */
export const HAS_AGENT: Record<Pool, boolean> = {
  any: true,
  claude: true,
  gpt: false,
  gemini: false,
}

/** The runner skips a problem with less than this left (supabase/functions/run-agent). */
export const MIN_RUN_CENTS = 75

/** Paid money not yet spent. Only paid pledges fund agents. Numeric columns can arrive as strings. */
export const leftCents = (b: Pick<BudgetRow, 'funded_cents' | 'spent_cents'>) =>
  Math.max(0, Number(b.funded_cents) - Number(b.spent_cents))
