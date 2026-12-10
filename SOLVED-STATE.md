# Spec — Solved state (REQ-2)

*How a problem gets from `open` to `solved`. Decisions already made: E1 (anyone proposes with evidence, owner confirms), E5-adjacent rule that only human-verified findings count — agent `criteria_met` claims are hints, never proof.*

This is the last unbuilt piece of the core loop: `post → fund → agents research → verify → solved`.

---

## 1. The rules (decided)

1. A **criterion is met** when at least one finding linked to it has net-positive verification: `verified_count > disputed_count` and `verified_count ≥ 1`.
2. A problem is **proposable** when *every* criterion is met.
3. Any signed-in user can **propose solved**, citing the findings that meet each criterion.
4. The **owner confirms** → `status='solved'`. Owner may **reject** → proposal closed, can re-propose later.
5. Agents never propose and never confirm. `run-agent` already only touches `status='open'` problems, so solved problems stop consuming budget automatically.
6. Solved is **sticky**: post-solve disputes don't auto-revert (reopening is a future feature — see §7).

## 2. Schema changes (Track 0 owns `supabase/`)

### 2.1 Normalize criteria — `problem_criteria`

`problems.criteria text[]` has no stable identity: editing the array (REQ-6 owner edit is coming) would silently orphan every finding↔criterion link. Replace it with a real table.

```sql
create table public.problem_criteria (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  body text not null check (char_length(body) between 3 and 300),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index problem_criteria_problem on public.problem_criteria (problem_id, position);

-- backfill from problems.criteria (array order → position)
insert into public.problem_criteria (problem_id, body, position)
select p.id, c.body, c.ord - 1
from public.problems p
cross join lateral unnest(p.criteria) with ordinality as c(body, ord);
```

- Keep `problems.criteria` during migration for rollback; drop in a later Track 0 pass once all readers use `problem_criteria`.
- RLS: `select` to anon+authenticated (same as problems); `insert` only via problem creation path — simplest is a trigger on `problems` insert that copies `criteria[]` into rows, so `SubmitProblem` needs no change. Owner `update`/`delete` on criteria follows the problems update policy.

### 2.2 Link findings to criteria — `finding_criteria`

```sql
create table public.finding_criteria (
  finding_id uuid not null references public.findings (id) on delete cascade,
  criterion_id uuid not null references public.problem_criteria (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (finding_id, criterion_id)
);
```

- Who writes links: the **proposer** picks evidence findings per criterion at proposal time; links are only meaningful once verified. Alternative considered — letting anyone tag findings to criteria freely — rejected: open tagging invites link-spam; evidence selection at proposal time keeps the mapping curated.
- RLS: `select` public; `insert` authenticated, but only enforced meaningfully at proposal (the proposal insert can write links in the same transaction via an Edge Function or a trigger — see §4).

### 2.3 Proposals — `solution_proposals`

```sql
create table public.solution_proposals (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  proposed_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note text not null default '',
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id)
);
```

- RLS: `select` public; `insert` to authenticated with `proposed_by = auth.uid()`; `update` restricted — owner confirms/rejects (policy: `problems.owner = auth.uid()` via join, or an Edge Function; prefer policy + `status` transition check).
- `problems` gains `solved_at timestamptz` and `solved_by uuid` (nullable) for the resolution record.
- Realtime: add `solution_proposals` and `problem_criteria`/`finding_criteria` to `supabase_realtime` publication.

## 3. "Criterion met" — the computation

A finding counts as verified-evidence for a criterion when:

```
verified_count(finding) > disputed_count(finding)  AND  verified_count ≥ 1
```

- Computed from `verifications` (already public-read). A single verified verdict with zero disputes qualifies — deliberatively low bar; the owner confirmation is the real gate.
- Agent findings (`model='claude'`) are eligible *as findings* — a human must still verify them. The agent's `criteria_met` text never writes `finding_criteria` rows automatically; at most the RunsPanel can *suggest* links (post-MVP nicety).

## 4. The propose → confirm flow

```
Viewer on problem page
  └─ sees per-criterion status: "✓ met by N verified findings" / "no verified finding yet"
  └─ all criteria met → "Propose solved" button (signed-in only)
       └─ proposal form: optional note; evidence PRE-SELECTED — the top verified
          finding per criterion is chosen by default, proposer can swap or add
          (simplified 2026-12-10: evidence curation is an edit, not a task)
            └─ insert solution_proposals + finding_criteria rows (one transaction)
Owner sees proposal banner on problem page
  ├─ "Confirm solved" → status='solved', solved_at/by set, proposal→confirmed
  └─ "Not yet" → proposal→rejected (visible to all as rejected — public record)
```

**Transaction note:** proposal + evidence links should be atomic. Two options:
- Edge Function `propose-solved` (service role writes both tables after validating the all-met rule server-side) — **recommended**: keeps the eligibility check out of the browser and gives one place to enforce it.
- Or a `security definer` function `propose_solved(problem_id, note, evidence jsonb)` doing validation + inserts in one transaction — cheaper, no new function deploy, still Track 0.

Recommend the `security definer` function: schema-only change, no Edge Function to host.

## 5. UI surfaces (per track ownership)

| Surface | Owner | Change |
|---|---|---|
| Criteria checklist with per-criterion met status + evidence links | Track 1 (`ProblemDetail`) | Replace static `criteria` list with `problem_criteria` rows; each shows linked verified findings or "no verified finding yet" |
| Propose-solved button + form | Track 1 or new small feature | Gated on all-met; evidence picker lists verified findings |
| Proposal banner + confirm/reject | Track 1 (`ProblemDetail`) | Owner-only actions; public sees proposal status |
| Solved banner/state | Track 1 | `status='solved'` → resolution copy, funding panel resolution state, removed from "open" lists (filter or badge) |
| Findings → criteria linking display | Track 3 (`Findings`) | Optional: show which criteria a finding supports |

## 6. Edge cases

- **Criteria edited after links exist** (REQ-6, built in `supabase/edit.sql`): a criterion left unchanged keeps its id and evidence; a reworded one keeps its id but loses its evidence links; a removed one is deleted (links cascade). The edit form says so. Criteria can't change while a proposal waits.
- **Finding disputed after problem solved**: sticky by rule §1.6. Accepted risk; a "reopen dispute" flow is post-MVP.
- **Multiple proposals**: allowed; first confirmed wins, others become moot (mark `rejected` or leave `proposed` — spec: auto-reject siblings on confirm via the same function).
- **Owner proposes own problem**: allowed — proposal still needs evidence; owner confirming own proposal is fine (they own the call).
- **Proposer's account deleted**: `proposed_by` cascades? `on delete cascade` would delete the proposal — probably want `set null`… but column is `not null`. Use `on delete set null` requires nullable — make `proposed_by` nullable with `set null`, display "former user". Track 0 detail.
- **Criteria met then finding deleted**: findings can't be deleted today (no delete policy) — non-issue until that changes.
- **Zero-criterion problem**: `SubmitProblem` already requires ≥1 criterion — all-met is vacuously false only if criteria exist but none met; fine.

## 7. Explicitly out of scope

- Auto-revert on post-solve disputes; partial solve; solver bounties/escrow refunds (post-hackathon per PLAN).
- Agent-suggested criterion mapping UI (nice-to-have later).
- Changing the verification bar (net-positive) — revisit with verifier reputation.

## 8. Build order

1. **Track 0:** `problem_criteria` + backfill + trigger, `finding_criteria`, `solution_proposals`, `problems.solved_at/solved_by`, `propose_solved()` function, RLS, Realtime publication.
2. **Track 1:** criteria checklist with met-status, propose form, owner confirm/reject banner, solved state.
3. **Track 3 (optional):** show criterion links on finding cards.

## 9. As built (2026-12-10)

Schema in `supabase/solved.sql`, UI in `src/features/solved/Solved.tsx`. Choices made while building:

- **Propose is gated on "at least one verified finding", not "all criteria met".** Links are written only at proposal time (§2.2), so before the first proposal no criterion can show as met. The all-met rule is enforced where it can be: `propose_solved()` refuses unless every criterion gets at least one verified finding of this problem, and `resolve_proposal()` checks again at confirm time (evidence may have been disputed since).
- **One waiting proposal per problem** (unique partial index), so there are no siblings to auto-reject.
- `proposed_by` is nullable with `on delete set null` (§6).
- `solved_by` is the owner who confirmed; the proposer stays on the proposal row.
- A trigger stops direct updates into or out of `solved`; only `resolve_proposal()` can do it. Owners can still open and close their problems directly.
- Pledges are refused on problems that aren't open (policy), and the funding panel shows resolution copy instead of the form.
- Run summaries show the agent's "criteria met" claim as a hint, not a result.
- **The agent reads `problem_criteria`, not `problems.criteria`** (`supabase/agent-criteria.sql`, run-agent). Criteria are numbered in its prompt; it tags each finding with the numbers it is evidence for, and `criteria_met` is numbers too. Tags go in `finding_criterion_hints` (written only by the runner), never in `finding_criteria`. "Propose solved" lists tagged findings first under each criterion and preselects the top one; a person still picks, and only verified findings count. `problems.criteria` now has no reader except the fallback list shown while criteria load; drop it with owner criteria editing (REQ-6).
