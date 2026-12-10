// Track 6: Stripe tells us a Checkout finished. Only this function marks pledges paid.
// Deploy with --no-verify-jwt: Stripe has no Supabase token; the Stripe signature is the check.
// Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//         checkout.session.expired, charge.refunded.
// Secrets: STRIPE_API_KEY, STRIPE_WEBHOOK_SECRET (whsec_, from the webhook endpoint in Stripe).
import Stripe from 'npm:stripe@17'
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '')
const crypto = Stripe.createSubtleCryptoProvider()
const ok = (msg: string) => new Response(msg, { status: 200 })

async function markPaid(s: Stripe.Checkout.Session) {
  const id = s.metadata?.pledge_id
  if (!id || s.payment_status !== 'paid') return 'not paid yet'
  const { data: pledge } = await db.from('pledges').select('amount_cents, status').eq('id', id).maybeSingle()
  if (!pledge) return 'no such pledge'
  if (pledge.amount_cents !== s.amount_total) throw new Error(`amount mismatch on pledge ${id}`)
  const ref = typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent?.id ?? s.id)
  const { error } = await db
    .from('pledges')
    .update({ status: 'paid', payment_ref: ref })
    .eq('id', id)
    .eq('status', 'recorded')
  if (error) throw error
  return 'paid'
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!secret) return new Response('webhook secret not set', { status: 503 })
  const signature = req.headers.get('Stripe-Signature') ?? ''
  const raw = await req.text()
  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(raw, signature, secret, undefined, crypto)
  } catch {
    return new Response('bad signature', { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        return ok(await markPaid(event.data.object))
      case 'checkout.session.expired': {
        // Abandoned checkout: drop the unpaid pledge so it doesn't show as money.
        const id = event.data.object.metadata?.pledge_id
        if (id) await db.from('pledges').delete().eq('id', id).eq('status', 'recorded')
        return ok('removed')
      }
      case 'charge.refunded': {
        // Full or partial, from refund-closed or by hand in the Stripe dashboard. amount_refunded is the
        // running total on the charge, so events arriving out of order never lower it.
        const charge = event.data.object
        const pi = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id
        if (!pi) return ok('no payment intent')
        const { data: pledge } = await db.from('pledges').select('id, refunded_cents').eq('payment_ref', pi).maybeSingle()
        if (!pledge) return ok('no such pledge')
        const refunded = Math.max(pledge.refunded_cents, charge.amount_refunded)
        const { error } = await db
          .from('pledges')
          .update({ refunded_cents: refunded, ...(charge.refunded ? { status: 'refunded' } : {}) })
          .eq('id', pledge.id)
        if (error) throw error
        return ok(charge.refunded ? 'refunded' : 'partly refunded')
      }
      default:
        return ok('ignored')
    }
  } catch (e) {
    // 500 makes Stripe retry later.
    console.error(e)
    return new Response('error', { status: 500 })
  }
})
