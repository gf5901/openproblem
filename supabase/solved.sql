-- REQ-2: solved state. Spec: SOLVED-STATE.md.
-- Criteria get their own rows, findings are linked to them as evidence, and a
-- proposal ("this is solved") waits for the owner to confirm or reject it.
-- Applied 2026-12-10 in the Supabase SQL editor, after schema.sql and ledger.sql.

-- 1. Criteria as rows. problems.criteria stays for now (the agent runner reads it).
create table public.problem_criteria (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index problem_criteria_problem on public.problem_criteria (problem_id, position);

insert into public.problem_criteria (problem_id, body, position)
select p.id, c.body, c.ord - 1
from public.problems p
cross join lateral unnest(p.criteria) with ordinality as c (body, ord)
where char_length(c.body) between 1 and 300;

-- New problems: copy criteria[] into rows, so posting a problem needs no change.
create function public.copy_criteria() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.problem_criteria (problem_id, body, position)
  select new.id, c.body, c.ord - 1
  from unnest(new.criteria) with ordinality as c (body, ord)
  where char_length(c.body) between 1 and 300;
  return new;
end $$;
create trigger problems_copy_criteria after insert on public.problems
  for each row execute function public.copy_criteria();

-- 2. Findings cited as evidence for a criterion. Written only by propose_solved().
create table public.finding_criteria (
  finding_id uuid not null references public.findings (id) on delete cascade,
  criterion_id uuid not null references public.problem_criteria (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (finding_id, criterion_id)
);
create index finding_criteria_criterion on public.finding_criteria (criterion_id);

-- 3. Proposals. Written only through propose_solved() and resolve_proposal().
create table public.solution_proposals (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  proposed_by uuid references auth.users (id) on delete set null,
  note text not null default '' check (char_length(note) <= 2000),
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);
create index solution_proposals_problem on public.solution_proposals (problem_id, created_at desc);
-- At most one proposal waits for the owner at a time.
create unique index solution_proposals_one_open on public.solution_proposals (problem_id) where status = 'proposed';

alter table public.problems
  add column solved_at timestamptz,
  add column solved_by uuid references auth.users (id) on delete set null;

-- 4. A finding is verified evidence when verified > disputed and verified >= 1.
create function public.finding_is_verified(f uuid) returns boolean
language sql stable set search_path = public as $$
  select coalesce(sum((verdict = 'verified')::int), 0) > coalesce(sum((verdict = 'disputed')::int), 0)
     and coalesce(sum((verdict = 'verified')::int), 0) >= 1
  from public.verifications where finding_id = f
$$;

-- Criteria of a problem with no verified evidence linked to them.
create function public.unmet_criteria(p uuid) returns integer
language sql stable set search_path = public as $$
  select count(*)::int from public.problem_criteria c
  where c.problem_id = p
    and not exists (select 1 from public.finding_criteria l
                    where l.criterion_id = c.id and public.finding_is_verified(l.finding_id))
$$;

-- Propose solved: evidence is {"<criterion id>": ["<finding id>", ...], ...}.
-- Every criterion needs at least one verified finding of this problem.
create function public.propose_solved(problem uuid, note text, evidence jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pid uuid;
  crit record;
  fid uuid;
  backed boolean;
begin
  if auth.uid() is null then raise exception 'Sign in to propose that this is solved.'; end if;
  if not exists (select 1 from problems where id = problem and status = 'open') then
    raise exception 'Only an open problem can be proposed as solved.';
  end if;
  if exists (select 1 from solution_proposals where problem_id = problem and status = 'proposed') then
    raise exception 'A proposal is already waiting for the owner.';
  end if;
  if not exists (select 1 from problem_criteria where problem_id = problem) then
    raise exception 'This problem has no criteria to meet.';
  end if;

  for crit in select id, position from problem_criteria where problem_id = problem order by position loop
    backed := false;
    for fid in select jsonb_array_elements_text(coalesce(evidence -> crit.id::text, '[]'))::uuid loop
      if not exists (select 1 from findings where id = fid and problem_id = problem) then
        raise exception 'Evidence must be findings on this problem.';
      end if;
      if public.finding_is_verified(fid) then
        insert into finding_criteria (finding_id, criterion_id) values (fid, crit.id) on conflict do nothing;
        backed := true;
      end if;
    end loop;
    if not backed then
      raise exception 'Criterion % needs at least one verified finding.', crit.position + 1;
    end if;
  end loop;

  insert into solution_proposals (problem_id, proposed_by, note)
  values (problem, auth.uid(), coalesce(trim(note), ''))
  returning id into pid;
  return pid;
end $$;

-- Owner confirms (problem becomes solved) or rejects (proposal closes, can propose again).
create function public.resolve_proposal(proposal uuid, confirm boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  pr solution_proposals;
begin
  select * into pr from solution_proposals where id = proposal for update;
  if pr.id is null or pr.status <> 'proposed' then
    raise exception 'This proposal has already been decided.';
  end if;
  if not exists (select 1 from problems where id = pr.problem_id and owner = auth.uid()) then
    raise exception 'Only the person who posted the problem can decide.';
  end if;

  if confirm then
    if public.unmet_criteria(pr.problem_id) > 0 then
      raise exception 'Some evidence has since been disputed: not every criterion has a verified finding now.';
    end if;
    update problems set status = 'solved', solved_at = now(), solved_by = auth.uid()
      where id = pr.problem_id and status = 'open';
    if not found then raise exception 'Only an open problem can be marked solved.'; end if;
  end if;

  update solution_proposals
    set status = case when confirm then 'confirmed' else 'rejected' end,
        resolved_at = now(), resolved_by = auth.uid()
    where id = proposal;
end $$;

-- 5. Access. Everyone reads; writes go only through the functions above.
alter table public.problem_criteria enable row level security;
alter table public.finding_criteria enable row level security;
alter table public.solution_proposals enable row level security;
create policy "read criteria" on public.problem_criteria for select using (true);
create policy "read evidence" on public.finding_criteria for select using (true);
create policy "read proposals" on public.solution_proposals for select using (true);
grant select on public.problem_criteria, public.finding_criteria, public.solution_proposals to anon, authenticated;

-- solved_at/solved_by are set only by resolve_proposal(), never by a direct update.
revoke update on public.problems from authenticated;
grant update (title, description, criteria, goal_cents, status) on public.problems to authenticated;

-- The owner may still open and close their problem directly, but not move it
-- into or out of solved: that happens only in resolve_proposal() (which runs
-- as the function owner, not as "authenticated").
create function public.guard_solved() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and new.status is distinct from old.status
     and 'solved' in (new.status, old.status) then
    raise exception 'A problem is marked solved only by confirming a proposal, and stays solved.';
  end if;
  return new;
end $$;
create trigger problems_guard_solved before update on public.problems
  for each row execute function public.guard_solved();

-- Pledges only to open problems.
drop policy "pledge" on public.pledges;
create policy "pledge" on public.pledges for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.problems p where p.id = problem_id and p.status = 'open'));

-- Functions are executable by everyone by default; narrow that.
revoke execute on function public.propose_solved(uuid, text, jsonb), public.resolve_proposal(uuid, boolean),
  public.copy_criteria() from public, anon;
grant execute on function public.propose_solved(uuid, text, jsonb), public.resolve_proposal(uuid, boolean) to authenticated;
grant execute on function public.finding_is_verified(uuid), public.unmet_criteria(uuid) to anon, authenticated;

grant all on public.problem_criteria, public.finding_criteria, public.solution_proposals to service_role;
grant execute on all functions in schema public to service_role;

alter publication supabase_realtime add table public.problem_criteria, public.finding_criteria,
  public.solution_proposals, public.problems;
