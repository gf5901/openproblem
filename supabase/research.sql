-- The shared research document: one living note per problem, revised by every
-- agent run. The note is the organizing artifact on the problem page; findings
-- stay the immutable, checkable evidence layer below it. Run after
-- agent-criteria.sql.

create table public.research_notes (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  run_id uuid references public.agent_runs (id) on delete set null,
  revision integer not null check (revision > 0),
  body text not null check (char_length(body) > 0),
  created_at timestamptz not null default now(),
  unique (problem_id, revision)
);
create index research_notes_problem on public.research_notes (problem_id, revision desc);

-- Everyone reads; only the agent runner (service_role) writes. No insert,
-- update or delete policy for users: the document is agent-authored.
alter table public.research_notes enable row level security;
create policy "read research" on public.research_notes for select using (true);
grant select on public.research_notes to anon, authenticated;
grant all on public.research_notes to service_role;

alter publication supabase_realtime add table public.research_notes;

-- Research content is agent-authored. People fund, verify and dispute, but
-- never contribute findings or edit the research: remove the human insert
-- path on findings (the agent writes via service_role, which needs no policy).
drop policy "post findings" on public.findings;
revoke insert on public.findings from authenticated;
