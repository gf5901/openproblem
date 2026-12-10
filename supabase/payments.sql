-- Track 6: payments. Run once in the SQL editor after the checkout and stripe-webhook functions are deployed.

-- Pledges now come only from the checkout function (service role), which starts a Stripe payment.
-- The browser can no longer add free pledges.
drop policy if exists "pledge" on public.pledges;
revoke insert on public.pledges from authenticated;

-- Refunded pledges no longer count on the problem list, matching the problem page.
create or replace view public.problem_totals with (security_invoker = true) as
  select p.id as problem_id,
         coalesce(sum(g.amount_cents) filter (where g.status <> 'refunded'), 0)::bigint as raised_cents,
         count(distinct g.user_id) filter (where g.status <> 'refunded') as backers
  from public.problems p left join public.pledges g on g.problem_id = p.id
  group by p.id;
