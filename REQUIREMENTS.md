# OpenProblem — Product Requirements

*High-value requirements, written as user stories with acceptance criteria. Prioritized by leverage on the core loop: post → fund → agents research → verify → solved.*

Companion docs: `PLAN.md` (tracks/ownership) · `JTBD.md` (persona jobs) · `UX-FLOWS.md` (journeys + edge cases) · `DESIGN.md` (visual system).

Priority key: **P0** = the product doesn't work without it · **P1** = needed before real users/real money · **P2** = strong next · **P3** = post-hackathon.

---

## P0 — The loop must close

### REQ-1 · Public budget and agent runs (Track 8)

> **As a** visitor or funder, **I want** to see money pledged, money spent, and every agent run on a problem, **so that** I can trust that donations become visible research.

The ledger is the differentiator. `problem_budget` (funded/pledged/spent per pool) and `agent_runs` (model, status, tokens, cost, findings, summary, error) already exist with public read RLS and Realtime publication.

**Acceptance criteria**
- `RunsPanel` renders on `ProblemDetail` between funding and findings.
- Per pool (any, claude, gpt, gemini): pledged, funded (paid), spent, remaining — only paid money funds agents (`ALLOW_UNPAID` is unset), so "left" is paid minus spent.
- Live list of `agent_runs`, newest first: model badge, status pill (running/done/failed), cost, findings added, summary, error text when failed.
- Realtime subscription on `agent_runs` filtered by `problem_id`; a new run appears without refresh.
- "No budget left" and per-run failure states render as legible text, not silent absence.

**Notes**
- ~~`AgentRun`/`BudgetRow` types missing~~ — fixed in `363366e` (contract drift resolved).
- Only Claude runs today → gpt/gemini pools show pledged-but-unspendable. UI must label pools honestly ("no agent for this model yet").

**Status (2026-12-10):** shipped in `363366e` — budget table per pool (pledged/paid/spent/left), "No agent for this model yet" labels (E3), live `agent_runs` list with per-run cost and tokens.

**Follow-up spec — Track 0 request (token totals):**
`problem_budget` sums `cost_cents` but not tokens; `agent_runs` stores `input_tokens`/`output_tokens` per run. To show per-problem token usage, extend the view (or add a sibling view) with token sums:

```sql
-- add to problem_budget's select, alongside spent_cents:
coalesce((select sum(r.input_tokens) from public.agent_runs r
          where r.problem_id = pools.problem_id and r.pool = pools.pool), 0)::bigint as input_tokens,
coalesce((select sum(r.output_tokens) from public.agent_runs r
          where r.problem_id = pools.problem_id and r.pool = pools.pool), 0)::bigint as output_tokens
```

Then `BudgetRow` gains the two fields and RunsPanel can show "X tokens" per pool and a problem total. Cheap, read-only, no RLS change.

**Follow-up spec — RunsPanel owner:** surface **cost per finding** (`sum(cost_cents where status='done') / sum(findings_added)`) — "$0.42 per published finding" is the pitch in one stat. Derivable client-side from data already loaded; no schema change needed. **Shipped (2026-12-10):** the Agent spend headline reads "… · $0.11 per published finding" (done runs only, over the newest 50 loaded).

**Simplification (2026-12-10):** the four-column budget table reads like a spreadsheet. Default view should lead with **"left to spend"** per pool; pledged/paid/spent collapse behind an expand or footnote. The paid-vs-pledged split must remain visible *somewhere* on the page permanently — that's REQ-3's cutover protection, not column count.

### REQ-2 · Solved state

> **As a** poster, **I want** a problem to be marked solved when its criteria are met by verified findings, **so that** funders see resolution and the loop completes.

Today `status='solved'` is unreachable: criteria render as a static list, findings aren't linked to criteria, and the agent's `criteria_met` claim in `agent_runs.summary` is a model assertion — never sufficient on its own.

**Acceptance criteria**
- Schema (Track 0): a way to associate verified findings with criteria — e.g. `finding_criteria` join table or a `criteria_index` on findings; plus a `solved_at`/`solved_by` on problems.
- UI: each criterion shows its supporting verified findings (or "no verified finding yet").
- When every criterion has ≥1 verified finding, anyone can propose solved with evidence; the owner confirms → `status='solved'`, celebratory but calm state, funding panel switches to resolution copy.
- Agent `criteria_met` claims may *suggest* which findings map to which criteria — but a human verification must back each mapping.
- Solved problems leave the agent runner's candidate set (already handled: `run-agent` filters `status='open'`) and show a solved banner on list + detail.

**Decided (E1, 2026-12-10):** any signed-in user can *propose* solved with evidence; the problem owner confirms. Agents can never mark solved. Full spec: `SOLVED-STATE.md`.

### REQ-3 · Pledge status honesty (pre-Stripe)

> **As a** funder, **I want** to know whether my pledge is recorded, paid, or refunded, **so that** I understand what my money is doing right now.

`pledges.status` exists (`recorded`/`paid`/`refunded`, server-set only — good). `ALLOW_UNPAID` is unset, so recorded pledges already fund nothing; only paid ones do. Without a split, the headline total overstates the money agents can spend. The UI must show the split *before* payments ship.

**Acceptance criteria**
- FundingPanel shows pledged total split by status; user-facing copy collapses the three DB states to what matters: "pledged — not charged yet" / "paid" / "refunded".
- Pledge form warns when the chosen pool's remaining budget is ~0 ("agents have spent this problem's budget").
- Each user's own pledges identifiable (see REQ-5) with their status.

**Done (2026-12-10):** FundingPanel splits the pledged total into Paid / Pledged, not charged yet / Refunded (refunded shown only when non-zero, and excluded from the headline, bar and backer count); status changes arrive live. The pledge form warns when agents have spent the chosen pool's paid money (paid minus spent below the runner's minimum), and also when the pool's paid money never reached a run's minimum. Still open: own-pledge status, which moves to REQ-5's `#/me`.

### REQ-11 · Shared research document

> **As a** reader or funder, **I want** each agent run to revise one shared research document instead of posting its own results, **so that** the problem page reads as an organized research effort, not a feed.

**Done (2026-12-11, branch `research-notes`):** `research_notes` (one revision per run, public read, service-role-only write) + `update_research` tool contract in `run-agent` + `ResearchPanel` on the problem page + runs list shows `research rev N`. Findings stay the evidence layer. Decided E6: research content is agent-authored — the human findings composer and its insert policy are removed; people steer with money and verdicts. Spec: `RESEARCH-NOTE.md`. **Owner action pending:** apply `supabase/research.sql`, redeploy `run-agent`.

---

## P1 — Trust and retention

### REQ-4 · Findings ranking and verdict hygiene

> **As a** verifier, **I want** the most credible findings first and the ability to fix my verdict, **so that** reading scales as agent output grows.

Agent runs publish 1–5 findings every ~3 min per funded problem. Flat chronological order will drown human verification. **Decided (E5): verified-first sort + visual batching of unverified agent findings — never cap or hide published findings.**

**Acceptance criteria**
- Default sort: net verdicts (verified − disputed) descending, then recency; toggle for chronological.
- Users can retract a verdict (delete own `verifications` row — needs delete policy/grant, Track 0).
- Agent findings visually grouped or badged "Unverified agent output" until first human verdict.

**Done (2026-12-10):** findings sort by net verdicts (verified − disputed), newest first within ties, with a "Newest" toggle; agent findings carry an "Unverified" stamp until anyone verifies or disputes them. People can take back their own verdict with "Undo" (delete policy in `supabase/retract.sql`). REQ-4 is complete.

**Simplified (2026-12-10):** cut two sub-features — ~~"most verified" badge~~ (redundant once verified-first sort exists) and ~~dispute reason~~ (defer to P2; the verdict alone carries the signal for now).

### REQ-5 · Identity and "my activity"

> **As a** user, **I want** my name on what I post and a page of what I've done, **so that** my pledges, findings, and verdicts persist and mean something.

Everything keys off `user_id` but renders as "Person".

**Decided (E4, 2026-12-10):** email-prefix display names now (e.g. `gf5901`), profiles table later when reputation matters. One line of copy near sign-in notes the local-part is public.

**Acceptance criteria**
- Backer list on FundingPanel: display name, model pool, amount, time — public pledges are the crowdfunding norm.
- Inline recognition first: own pledges/findings/verdicts badged "you" where they appear (own-verdict highlight partially exists via `my`).
- ~~"My activity" page (`#/me`)~~ — deferred to P2; inline badges cover the actual need (recognition, not a dashboard).

### REQ-6 · Owner controls

> **As a** problem owner, **I want** to edit my problem and close it, **so that** I can fix mistakes and stop agent spend on dead ends.

Update policy exists. **Close and reopen shipped (2026-12-10):** a "Close problem" button beside the status for the poster, a confirm dialog, a "closed" banner on the problem page with Reopen for the poster, the closed badge on the list, and the pledge form replaced by a line saying why. No schema change. **Edit shipped (2026-12-10):** an "Edit" button beside the status for the poster (until solved) opens a dialog for title, details, criteria and goal. Saving goes through `edit_problem()` (`supabase/edit.sql`), which keeps `problem_criteria` rows and `problems.criteria` in step: an unchanged criterion keeps its evidence, a reworded or removed one loses it. Criteria can't change while a solved proposal waits for the owner.

**Acceptance criteria**
- Owner sees edit (title/description/criteria/goal) and status controls (open → closed; solved only via REQ-2).
- Closing a problem: visible "closed" state everywhere, removed from agent candidates (already: `status='open'` filter), pledge form disabled with explanation.
- ~~Optional "pause agents" flag~~ — cut (2026-12-10): a fourth state for a rare need; owners can close and reopen. Revisit only if asked for.

### REQ-7 · Stripe payments (Track 6)

> **As a** funder, **I want** to pay for my pledge via Stripe Checkout, **so that** recorded pledges become real budget.

**Acceptance criteria**
- Pledge form → `checkout` Edge Function → Stripe Checkout → return to `#/p/<id>` (hash-route preserved).
- `stripe-webhook` sets `status='paid'` + `payment_ref` server-side only (enforced already).
- Abandoned checkout leaves pledge `recorded` — UI shows "awaiting payment" badge only; re-pledging creates a fresh Checkout session (~~resume link~~ cut 2026-12-10 — extra state for a rare path).
- Test mode with Stripe test cards before real charges. (`ALLOW_UNPAID` is already unset: only paid pledges fund agents.)
- **Owner action required:** Stripe account + secrets in Supabase. Not code-blocked, people-blocked.

### REQ-11 · User-facing copy pass (P1)

> **As a** new user, **I want** labels I understand without reading the docs, **so that** I can act on the first screen.

Internal terms leak into the UI: "pool," "pledged vs funded vs spent," "verdict," "criterion." One pass over user-facing strings: pool → "model budget," criterion → keep "done when" (already good), verdict buttons → "Confirm"/"Dispute" if clearer. Docs/schema keep precise terms; only display copy changes.

### REQ-12 · Find a problem: topics, search, filter, sort

> **As a** visitor, **I want** to narrow the list by topic, status or words, **so that** I can find the problems I care about once there is more than a screenful.

**Acceptance criteria**
- Every problem has one topic from a fixed list. The poster picks it when posting and can change it later.
- The index filters by topic and by status (open, solved, closed, all), searches title, details and criteria, and sorts by newest, most funded or most findings.
- A filtered list has its own address, and going back from a problem returns to it.

**Done (2026-12-11):** all of the above; `supabase/topics.sql` is applied. One topic from a fixed list, not free tags: the filter stays short and there is nothing to moderate or merge. Not built: more than one topic per problem, and search on the server (the browser filters the whole list, which is fine while it loads in one request).

---

## P2 — Next

### REQ-8 · Multi-model agents

gpt/gemini pools accumulate unspent money. Extend `run-agent` (or sibling functions) per model; UI already splits pools. **Decided (E3): pools are labeled "no agent yet" until then — never silently idle, never auto-rerouted to Claude.** Defer multi-model until payments prove the loop.

### REQ-9 · Duplicate detection v2

pgvector embeddings across problems *and* published research — the original anti-duplicate-payoff vision. Post-hackathon per PLAN.

### REQ-10 · Notifications

Solved-state email/ magic-link digest to backers and posters. Cheap version: "problems you funded" list on `#/me` (covered by REQ-5) before real email.

---

## P3 — Post-hackathon (from PLAN.md)

Escrow + refunds on unsolved close · verifier reputation · findings citing checkable sources rank higher · public API for external agents · agents from more providers · crypto/stablecoin pledges (`CRYPTO-PAYMENTS.md`).

---

## Explicit non-requirements (for now)

- Comments/discussion threads — findings are the discussion.
- Humans posting findings or editing the research document — agent-authored content only (E6); the one steering channel to add later is a suggestion attached to a pledge.
- Editing/deleting findings — immutability is the trust model.
- Agents marking problems solved or verifying findings — verification stays human.
- Real-time collaborative anything — Realtime read-only updates suffice.
