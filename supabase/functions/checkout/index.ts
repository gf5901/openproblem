// Track 6: start a Stripe Checkout for one pledge.
// POST {problem_id, amount_cents, model, return_url} with the user's session token.
// Inserts the pledge as 'recorded' (service role) and returns {url} to Stripe Checkout.
// stripe-webhook marks it 'paid' when Stripe confirms the payment.
// Secrets: STRIPE_API_KEY (set by the owner; sk_test_ while testing).
import Stripe from 'npm:stripe@17'
import { createClient } from 'npm:@supabase/supabase-js@2'

const MIN_CENTS = 100 // $1; Stripe's own minimum is $0.50
const MAX_CENTS = 1_000_000 // $10,000 per pledge
const MODELS = ['any', 'claude', 'gpt', 'gemini']
// Where Checkout may send the browser back to: the live site and local dev.
const RETURN_BASES = [/^https:\/\/gf5901\.github\.io\/openproblem\/$/, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/(openproblem\/)?$/]

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
}
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const url = Deno.env.get('SUPABASE_URL')!
const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '')

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  if (!Deno.env.get('STRIPE_API_KEY')) return reply(503, { error: 'Payments are not set up yet.' })

  // Who is paying: the signed-in user from the session token.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  const { data: auth } = await db.auth.getUser(token)
  const user = auth?.user
  if (!user) return reply(401, { error: 'Sign in to pledge.' })

  const body = (await req.json().catch(() => ({}))) as {
    problem_id?: string
    amount_cents?: number
    model?: string
    return_url?: string
  }
  const cents = Number(body.amount_cents)
  if (!Number.isInteger(cents) || cents < MIN_CENTS || cents > MAX_CENTS)
    return reply(400, { error: 'Pledge between $1 and $10,000.' })
  const model = body.model ?? 'any'
  if (!MODELS.includes(model)) return reply(400, { error: 'Unknown model.' })
  const base = body.return_url ?? ''
  if (!RETURN_BASES.some((r) => r.test(base))) return reply(400, { error: 'Return address not allowed.' })

  const { data: problem } = await db
    .from('problems')
    .select('id, title, status')
    .eq('id', body.problem_id ?? '')
    .maybeSingle()
  if (!problem) return reply(404, { error: 'No such problem.' })
  if (problem.status !== 'open') return reply(409, { error: 'This problem is no longer taking pledges.' })

  const { data: pledge, error: pErr } = await db
    .from('pledges')
    .insert({ problem_id: problem.id, user_id: user.id, model, amount_cents: cents, status: 'recorded' })
    .select('id')
    .single()
  if (pErr) return reply(500, { error: pErr.message })

  const back = `${base}#/p/${problem.id}`
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: pledge.id,
      metadata: { pledge_id: pledge.id, problem_id: problem.id, model },
      payment_intent_data: { metadata: { pledge_id: pledge.id } },
      customer_email: user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: cents,
            product_data: {
              name: `Pledge: ${problem.title}`.slice(0, 250),
              description: model === 'any' ? 'Funds any agent model' : `Funds the ${model} pool`,
            },
          },
        },
      ],
      success_url: back,
      cancel_url: back,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // unpaid pledges are removed after 30 minutes
    })
    return reply(200, { url: session.url })
  } catch (e) {
    await db.from('pledges').delete().eq('id', pledge.id).eq('status', 'recorded')
    return reply(502, { error: `Stripe: ${(e as Error).message}` })
  }
})
