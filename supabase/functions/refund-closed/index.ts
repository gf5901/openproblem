// Refund policy, "Problem closed unsolved": for each problem closed for 24 hours or more,
// refund the money still unspent in each pool to the backers who paid into it, pro rata.
// Called by Supabase Cron every 15 minutes (supabase/refunds.sql). Deploy with --no-verify-jwt.
// Safe to call any time: it only refunds what the policy says, and Stripe idempotency keys
// make a repeated call with the same ledger state a no-op.
// Secrets: STRIPE_API_KEY.
import Stripe from 'npm:stripe@17'
import { createClient } from 'npm:@supabase/supabase-js@2'

const GRACE_MS = 24 * 60 * 60_000 // reopening within a day cancels the refund
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '')
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

type Pledge = { id: string; model: string; amount_cents: number; refunded_cents: number; payment_ref: string | null }
type Budget = { pool: string; funded_cents: number; spent_cents: number }

/** Split `cents` across pledges in proportion to what is left of each, never more than that. */
export function shares(cents: number, pledges: Pledge[]): Map<string, number> {
  const left = pledges.map((p) => ({ id: p.id, left: p.amount_cents - p.refunded_cents })).filter((p) => p.left > 0)
  const total = left.reduce((s, p) => s + p.left, 0)
  const out = new Map<string, number>()
  if (total <= 0 || cents <= 0) return out
  for (const p of left) {
    const share = Math.min(p.left, Math.floor((cents * p.left) / total))
    if (share > 0) out.set(p.id, share)
  }
  return out
}

Deno.serve(async () => {
  if (!Deno.env.get('STRIPE_API_KEY')) return reply(503, { error: 'Payments are not set up.' })
  const cutoff = new Date(Date.now() - GRACE_MS).toISOString()
  const { data: problems, error } = await db.from('problems').select('id').eq('status', 'closed').lte('closed_at', cutoff)
  if (error) return reply(500, { error: error.message })

  const done: { pledge: string; cents: number }[] = []
  const failed: { pledge: string; error: string }[] = []
  for (const { id: problemId } of problems ?? []) {
    const [{ data: budgets }, { data: pledges }] = await Promise.all([
      db.from('problem_budget').select('pool, funded_cents, spent_cents').eq('problem_id', problemId),
      db
        .from('pledges')
        .select('id, model, amount_cents, refunded_cents, payment_ref')
        .eq('problem_id', problemId)
        .eq('status', 'paid')
        .like('payment_ref', 'pi_%'), // real Stripe payments only, not manual test rows
    ])
    for (const b of (budgets ?? []) as Budget[]) {
      const unspent = Math.floor(Number(b.funded_cents) - Number(b.spent_cents))
      const inPool = ((pledges ?? []) as Pledge[]).filter((p) => p.model === b.pool)
      for (const [pledgeId, cents] of shares(unspent, inPool)) {
        const p = inPool.find((x) => x.id === pledgeId)!
        try {
          await stripe.refunds.create(
            { payment_intent: p.payment_ref!, amount: cents, reason: 'requested_by_customer', metadata: { pledge_id: p.id, why: 'problem closed unsolved' } },
            { idempotencyKey: `refund-closed:${p.id}:${p.refunded_cents}:${cents}` },
          )
          // Record now so the next run doesn't refund it again; the webhook confirms from Stripe.
          const refunded = p.refunded_cents + cents
          await db
            .from('pledges')
            .update({ refunded_cents: refunded, ...(refunded >= p.amount_cents ? { status: 'refunded' } : {}) })
            .eq('id', p.id)
            .eq('refunded_cents', p.refunded_cents)
          done.push({ pledge: p.id, cents })
        } catch (e) {
          failed.push({ pledge: p.id, error: (e as Error).message })
        }
      }
    }
  }
  if (failed.length) console.error('refund-closed failures', failed)
  return reply(200, { problems: problems?.length ?? 0, refunded: done, failed })
})
