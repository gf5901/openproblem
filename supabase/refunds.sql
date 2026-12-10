-- Refunds (terms, "Problem closed unsolved"): unspent paid money on a closed problem goes back
-- to its backers, pro rata, 24 hours after closing unless the problem is reopened first.
-- Run after the refund-closed function is deployed.

-- How much of each pledge Stripe has refunded. status = 'refunded' only once all of it is.
alter table public.pledges add column refunded_cents integer not null default 0
  check (refunded_cents >= 0 and refunded_cents <= amount_cents);

-- When the problem was last closed; cleared on reopen. Set by the database, not the browser.
alter table public.problems add column closed_at timestamptz;
create function public.track_closed_at() returns trigger language plpgsql as $$
begin
  if new.status = 'closed' and old.status is distinct from 'closed' then new.closed_at := now();
  elsif new.status <> 'closed' then new.closed_at := null;
  end if;
  return new;
end $$;
create trigger problems_track_closed_at before update of status on public.problems
  for each row execute function public.track_closed_at();
update public.problems set closed_at = now() where status = 'closed' and closed_at is null;

-- Budgets and totals count what is left of each pledge after refunds.
create or replace view public.problem_budget with (security_invoker = true) as
  with pools as (
    select p.id as problem_id, m.pool
    from public.problems p cross join (values ('any'), ('claude'), ('gpt'), ('gemini')) as m (pool)
  )
  select pools.problem_id,
         pools.pool,
         coalesce((select sum(g.amount_cents - g.refunded_cents) from public.pledges g
                   where g.problem_id = pools.problem_id and g.model = pools.pool
                     and g.status in ('paid', 'refunded')), 0)::bigint as funded_cents,
         coalesce((select sum(g.amount_cents - g.refunded_cents) from public.pledges g
                   where g.problem_id = pools.problem_id and g.model = pools.pool), 0)::bigint as pledged_cents,
         coalesce((select sum(cost_cents) from public.agent_runs r
                   where r.problem_id = pools.problem_id and r.pool = pools.pool), 0)::numeric(12, 4) as spent_cents
  from pools;

create or replace view public.problem_totals with (security_invoker = true) as
  select p.id as problem_id,
         coalesce(sum(g.amount_cents - g.refunded_cents), 0)::bigint as raised_cents,
         count(distinct g.user_id) filter (where g.status <> 'refunded') as backers
  from public.problems p left join public.pledges g on g.problem_id = p.id
  group by p.id;

-- Every 15 minutes, refund what's unspent on problems closed for 24 hours or more.
select cron.schedule(
  'refund-closed',
  '*/15 * * * *',
  $$ select net.http_post(
       url := 'https://rurbxwljybceabhdobkv.supabase.co/functions/v1/refund-closed',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb
     ) $$
);
