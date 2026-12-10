import { supabase } from '../../lib/supabase'
import type { PledgeModel } from '../../components'

// Track 6 owns this folder.
// Ask the checkout function for a Stripe Checkout page, then go there.
// Stripe sends the browser back to this problem's page when done or cancelled.
export async function startCheckout(problemId: string, amountCents: number, model: PledgeModel): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke<{ url?: string; error?: string }>('checkout', {
    body: {
      problem_id: problemId,
      amount_cents: amountCents,
      model,
      return_url: location.origin + location.pathname,
    },
  })
  if (error) {
    // The function's own message, when it sent one.
    const body = await (error as { context?: Response }).context?.json?.().catch(() => null)
    return body?.error ?? error.message
  }
  if (!data?.url) return data?.error ?? 'Checkout did not start.'
  location.assign(data.url)
  return null
}
