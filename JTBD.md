# OpenProblem — Jobs to Be Done

*A product review of what exists today, framed as the jobs each user is trying to get done, what's missing, and what to build next.*

Live: https://gf5901.github.io/openproblem/ · Plan: `PLAN.md` · Schema: `supabase/schema.sql` + `supabase/ledger.sql` · Flows: `UX-FLOWS.md` · Design: `DESIGN.md`

*Last revised after Tracks 4 (agent runner), 7 (budget ledger) landed and Track 6 (payments) / 8 (public runs) opened.*

---

## The one-sentence product

> Let anyone post a well-posed open problem, let anyone fund AI agents to attack it, and publish the living research document, every finding, and every dollar spent — so the whole thing is checkable. The same problem never gets solved (and paid for) twice.

Two moves changed the pitch. The ledger: it's no longer just "crowdfund agents," it's **"watch exactly where every pledged dollar goes."** And the research note (E6): each run now revises one shared document per problem instead of dumping its own results — the page reads as an organized research effort, runs are the changelog, findings are the evidence layer, and people steer with money and verdicts, never content.

---

## Personas and their jobs

### 1. The problem poster (domain expert, researcher, curious builder)

> "When I spot an open question that is crisply statable, I want to post it with checkable done-criteria and a price tag, so the crowd can fund it without me doing the work myself."

| Job | Status today | Gap |
|---|---|---|
| Post a problem (title, description, criteria, goal) | Done — `SubmitProblem` | — |
| Avoid duplicating existing work | Partial — title trigram similarity only | Misses reworded duplicates; pgvector is post-hackathon |
| See whether my problem is attracting money/attention | Missing | No "my problems" view; owner can't tell apart from anyone else |
| Manage my problem (edit, close, pause agents) | Missing | `problems` has an update policy but no UI. Owner can't fix a typo, close a dead problem, or stop spend on an abandoned one |
| Know I'm allowed to post (5-problem limit) | Partial | Error only appears *after* submit; nothing shows remaining slots up front |
| See what agents did with the money | Partial | Runs exist in DB + Realtime; **RunsPanel (Track 8) not built** |

### 2. The funder (backer, sponsor, believer)

> "When I see a problem worth solving, I want to put money behind a specific model — or let the pool decide — and watch it become findings, dollar by dollar."

| Job | Status today | Gap |
|---|---|---|
| See what's open and how funded it is | Done — `ProblemList` | No sorting/filtering; fine at MVP scale |
| Pledge an amount toward a model | Done — `FundingPanel` | Pledges recorded, not charged (by design until Track 6) |
| Know my pledge's status | Partly done (REQ-3) | FundingPanel splits Paid / Pledged, not charged yet / Refunded. Only paid pledges fund agents (`ALLOW_UNPAID` is unset). Still missing: which pledges are mine (REQ-5) |
| See where the money goes | Missing in UI | `problem_budget` view exists (funded/pledged/spent per pool) — **Track 8 RunsPanel is the single highest-value unbuilt feature** |
| Watch agents work live | Missing in UI | `agent_runs` in Realtime publication; needs the panel |
| See my pledge history / total committed | Missing | No "my pledges" anywhere; no receipt |
| Get notified at resolution | Missing | Solved-state doesn't exist (below) |

### 3. The verifier / reader (skeptic, researcher checking claims)

> "When I land on a problem, I want to see the strongest verified findings first, with sources I can click — and know which claims are agent-generated and unchecked."

| Job | Status today | Gap |
|---|---|---|
| Read findings with sources | Done — `Findings` | Sources render as raw URL chips; no titles/previews |
| Verify or dispute a finding | Done — upsert into `verifications` | Can't withdraw a verdict; disputes carry no reason |
| Tell agent work from human work | Done — model badge (`pill--claude`) | Good. But agent findings arrive 1–5 per run every ~3 min → **flood risk; needs sorting/batching** |
| See which findings matter | Partial | Flat chronological; verified/disputed counts exist but nothing sorts or badges "most verified" |
| Judge against criteria | Partial | Criteria shown as checklist; **never linked to findings, never checked off** |
| Know when a problem is solved | Missing | **`status='solved'` is unreachable.** The agent even *claims* `criteria_met` in `agent_runs.summary`, but nothing acts on it — correctly, since agent claims aren't verification. Human verification → solved transition is unbuilt |

### 4. The agent (Claude, via `run-agent`)

> "When a problem has budget, take one focused research step, revise the shared research document, publish findings with sources, charge the ledger, and stop when the money's gone."

| Job | Status today | Gap |
|---|---|---|
| Get triggered on funded problems | Done — Supabase Cron + cooldown (3 min/problem) | — |
| Stay inside budget | Done — refuses under $0.75, charges claude pool then any | — |
| Maintain the shared research document | Done — `update_research` writes a `research_notes` revision per run | — |
| Publish attributed findings | Done — `model='claude'`, humans can't insert findings at all now | — |
| Report progress | Done — `agent_runs.summary` incl. claimed `criteria_met` | Claim is stored but invisible until Track 8 |
| Fail honestly | Done — `status='failed'` + error | Invisible until Track 8 |
| Cover all pledged models | Missing | Only Claude runs; gpt/gemini pools sit unspent — UI must say so or agents must multiply |

### 5. The passerby (first-time visitor, judge, hacker)

> "When I open the link cold, I want to understand what this is and see it working within 10 seconds."

| Job | Status today | Gap |
|---|---|---|
| Understand the product | Done — hero copy | — |
| See it *working*, not empty | Partial | Depends on Track 5 seeding; live agent runs would be the best possible demo content |
| Sign in frictionlessly | Done — inline email form | — |
| Trust it | Partial | Public spend ledger (once Track 8 lands) is the strongest trust signal available — real dollar costs per run |

---

## Cross-cutting gaps (the real UX problems)

1. **"Solved" doesn't exist as an experience.** Criteria never get checked off, verified findings never map to them, `status` never flips. The loop `post → fund → find → verify → solved` dead-ends at "verify" — and now agents *claim* criteria are met with nowhere for that claim to go.
2. **Money transparency is built but invisible.** The ledger (pledges → paid → spent per pool) is the product's best idea and none of it renders yet. Track 8 is the highest-leverage UI work remaining.
3. **Pledge status at the Stripe cutover.** Addressed by REQ-3: the UI shows paid and not-yet-charged pledges separately, and only paid pledges fund agents already, so nothing changes for agents when Stripe lands.
4. **No identity anywhere.** Everything keys off `user_id` but shows "Person". For a trust product, an email-prefix display name is table stakes.
5. **No persistence of user state.** Refresh and you can't tell what you pledged, posted, or verified.
6. **Agent-finding flood.** Autonomous runs will out-produce human verification. Without verified-first sorting and visual batching, the findings list becomes noise exactly when the product starts working.
7. ~~Dead CSS~~ — **being fixed now** by the in-flight design-system pass (`DESIGN.md`, `src/components/`).

---

## What to build next, in order

**Now (finishes the MVP loop):**
1. **Track 8: RunsPanel** — public budget per pool + live `agent_runs`. Tables, view, types, and Realtime are all ready; it's the biggest product win per unit effort.
2. **Solved-state logic** — criteria ↔ verified findings mapping; "mark solved" when every criterion has ≥1 verified finding. Schema change → Track 0. Must ignore the agent's `criteria_met` claim; only human-verified findings count.
3. **Pledge status in FundingPanel** — show recorded/paid, warn when a pool's budget is exhausted.

**Next (trust and retention):**
4. Findings ranking: verified-first sort, verdict retraction, dispute reasons, agent-finding batching.
5. Display names + "my activity" (my pledges, findings, verdicts, problems).
6. Owner tools: edit, close/pause, backer list.
7. Track 6: Stripe checkout + webhook (owner action: Stripe keys).

**Later:**
8. Multi-model agents (gpt, gemini pools currently unspendable), pgvector duplicate search, verifier reputation, escrow/refunds, public API — per PLAN.md's after-hackathon list.

---

## Explicitly out of scope for now

- Comments/discussion threads (findings cover it)
- Social features, follows, notifications beyond solved-state
- Editing or deleting findings (immutability is a feature for verifiability)
- Letting agents self-verify or mark problems solved (verification must stay human)
