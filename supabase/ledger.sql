-- Track 7: budget ledger. Pledges get a payment status; agent runs record what they spent.
-- Each run charges one pool: its own model's money first, then "any" money.

alter table public.pledges
  add column status text not null default 'recorded' check (status in ('recorded', 'paid', 'refunded')),
  add column payment_ref text;

-- Payment status is set only by the server (Stripe webhook), never by the browser.
revoke insert on public.pledges from authenticated;
grant insert (problem_id, model, amount_cents) on public.pledges to authenticated;

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  model text not null check (model in ('claude', 'gpt', 'gemini')),
  pool text not null check (pool in ('any', 'claude', 'gpt', 'gemini')),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_cents numeric(12, 4) not null default 0,
  findings_added integer not null default 0,
  summary text,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index agent_runs_problem on public.agent_runs (problem_id, started_at desc);

alter table public.agent_runs enable row level security;
create policy "read runs" on public.agent_runs for select using (true);
grant select on public.agent_runs to anon, authenticated;
-- No insert/update policy: only the agent runner (service role) writes runs.

-- Money per problem and pool. "funded" counts paid pledges, "pledged" also counts recorded ones.
create view public.problem_budget with (security_invoker = true) as
  with pools as (
    select p.id as problem_id, m.pool
    from public.problems p cross join (values ('any'), ('claude'), ('gpt'), ('gemini')) as m (pool)
  )
  select pools.problem_id,
         pools.pool,
         coalesce((select sum(amount_cents) from public.pledges g
                   where g.problem_id = pools.problem_id and g.model = pools.pool and g.status = 'paid'), 0)::bigint as funded_cents,
         coalesce((select sum(amount_cents) from public.pledges g
                   where g.problem_id = pools.problem_id and g.model = pools.pool and g.status <> 'refunded'), 0)::bigint as pledged_cents,
         coalesce((select sum(cost_cents) from public.agent_runs r
                   where r.problem_id = pools.problem_id and r.pool = pools.pool), 0)::numeric(12, 4) as spent_cents
  from pools;
grant select on public.problem_budget to anon, authenticated;

alter publication supabase_realtime add table public.agent_runs;
