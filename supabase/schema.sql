-- OpenProblem schema: problems, pledges (per agent model), findings, verifications.
create extension if not exists pg_trgm;

create table public.problems (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  description text not null default '',
  criteria text[] not null default '{}',
  goal_cents integer not null check (goal_cents > 0),
  status text not null default 'open' check (status in ('open', 'solved', 'closed')),
  created_at timestamptz not null default now()
);
create index problems_title_trgm on public.problems using gin (title gin_trgm_ops);

create table public.pledges (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  model text not null default 'any' check (model in ('any', 'claude', 'gpt', 'gemini')),
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default now()
);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  author uuid default auth.uid() references auth.users (id) on delete set null,
  model text check (model in ('claude', 'gpt', 'gemini')),
  body text not null check (char_length(body) > 0),
  sources text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.verifications (
  finding_id uuid not null references public.findings (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  verdict text not null check (verdict in ('verified', 'disputed')),
  created_at timestamptz not null default now(),
  primary key (finding_id, user_id)
);

-- At most 5 problems per person.
create function public.limit_problems() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.problems where owner = new.owner) >= 5 then
    raise exception 'You can post at most 5 problems.';
  end if;
  return new;
end $$;
create trigger problems_limit before insert on public.problems
  for each row execute function public.limit_problems();

-- Similar open problems for a draft title (duplicate-work check).
create function public.similar_problems(q text)
returns table (id uuid, title text, score real)
language sql stable set search_path = public as $$
  select p.id, p.title, similarity(p.title, q) as score
  from public.problems p
  where similarity(p.title, q) > 0.15
  order by score desc
  limit 5
$$;

-- Funding totals per problem and model.
create view public.problem_totals with (security_invoker = true) as
  select p.id as problem_id,
         coalesce(sum(g.amount_cents), 0)::bigint as raised_cents,
         count(distinct g.user_id) as backers
  from public.problems p left join public.pledges g on g.problem_id = p.id
  group by p.id;

alter table public.problems enable row level security;
alter table public.pledges enable row level security;
alter table public.findings enable row level security;
alter table public.verifications enable row level security;

create policy "read problems" on public.problems for select using (true);
create policy "post problems" on public.problems for insert to authenticated with check (owner = auth.uid());
create policy "update own problems" on public.problems for update to authenticated using (owner = auth.uid());

create policy "read pledges" on public.pledges for select using (true);
create policy "pledge" on public.pledges for insert to authenticated with check (user_id = auth.uid());

create policy "read findings" on public.findings for select using (true);
create policy "post findings" on public.findings for insert to authenticated
  with check (author = auth.uid() and model is null);

create policy "read verifications" on public.verifications for select using (true);
create policy "verify" on public.verifications for insert to authenticated with check (user_id = auth.uid());
create policy "change verdict" on public.verifications for update to authenticated using (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.problems, public.pledges, public.findings, public.verifications, public.problem_totals to anon, authenticated;
grant insert, update on public.problems to authenticated;
grant insert on public.pledges, public.findings to authenticated;
grant insert, update on public.verifications to authenticated;
grant execute on function public.similar_problems(text) to anon, authenticated;

alter publication supabase_realtime add table public.pledges, public.findings, public.verifications;

-- Applied after: the agent runner (service role) needs table access, which this project doesn't grant automatically.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
