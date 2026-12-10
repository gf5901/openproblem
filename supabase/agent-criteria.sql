-- The agent reads criteria from problem_criteria (not problems.criteria) and
-- tags each finding with the criteria it supports. Tags are hints: they only
-- preselect evidence in "Propose solved". Real evidence links stay in
-- finding_criteria, written only by propose_solved().
-- Run after solved.sql.

create table public.finding_criterion_hints (
  finding_id uuid not null references public.findings (id) on delete cascade,
  criterion_id uuid not null references public.problem_criteria (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (finding_id, criterion_id)
);
create index finding_criterion_hints_criterion on public.finding_criterion_hints (criterion_id);

-- Everyone reads; only the agent runner (service_role) writes.
alter table public.finding_criterion_hints enable row level security;
create policy "read hints" on public.finding_criterion_hints for select using (true);
grant select on public.finding_criterion_hints to anon, authenticated;
grant all on public.finding_criterion_hints to service_role;

alter publication supabase_realtime add table public.finding_criterion_hints;
