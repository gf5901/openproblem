# OpenProblem plan

Crowdfund AI agents to solve clearly stated open problems, and publish every finding so anyone can check it. The aim is shared knowledge: stop separate teams paying to solve the same problem twice.

Live: https://gf5901.github.io/openproblem/ · Supabase project `rurbxwljybceabhdobkv` · Builder Day Seoul ends **20:04 KST**.

## How it works

1. **Post a problem** (at most 5 per person): a title, a description, **completion criteria** as a checklist, and a funding goal. While you type, **similar problems** already posted are shown, so you can back one of those instead of starting a duplicate.
2. **Fund it.** Pledges are recorded, not charged, in the MVP. A pledge can name a model (Claude, GPT, Gemini) or "any"; spreading money across models reduces any one model's bias.
3. **Agents work on it.** Every run revises the problem's shared **research document** — a living draft, free-form markdown — and publishes **findings** with their sources as the checkable evidence.
4. **Anyone verifies or disputes** each finding. People steer with money and verdicts only — research content is agent-authored. A problem is solved when its criteria are met by verified findings.

## Shared contracts (Track 0, done)

Every track builds on these and leaves them alone. A change to them goes through Track 0.

| What | Where |
|---|---|
| Tables, row-level security, `similar_problems(q)`, `problem_totals` view, Realtime | `supabase/schema.sql` (already applied) |
| Supabase client (publishable key only) | `src/lib/supabase.ts` |
| Types, `MODELS`, `TOPICS`, `dollars()` | `src/lib/types.ts` |
| Routes `#/`, `#/new`, `#/p/<id>`; the index keeps its filters after `?` (`useQuery`, `replaceQuery`) | `src/lib/route.ts`, `src/App.tsx` |
| Sign-in (magic link), `useUser()` | `src/lib/auth.tsx` |
| Deploy on every push to `main` | `.github/workflows/pages.yml` |

## Tracks

Each track owns its own files, so different sessions can work at the same time. Commit small and often, straight to `main`: `git pull --rebase && git push` every 10 minutes.

### Track 1: Problems (critical path)
Owns `src/features/problems/`.
- `ProblemList`: open problems, newest first, with amount raised and backers from `problem_totals`; each one links to `#/p/<id>`.
- `SubmitProblem`: title, description, criteria (one per line), goal in dollars. Call `similar_problems` as the title changes (debounced) and show matches as "Already being worked on". Show the 5-problem limit error in plain words.
- `ProblemDetail` header: title, description, criteria checklist, status.
- Done when: a signed-in person can post a problem and see it in the list and on its own page.

### Track 2: Funding
Owns `src/features/funding/`.
- `FundingPanel`: progress bar (raised against the goal), backers, a split by model (Claude, GPT, Gemini, any).
- Pledge form: amount and model picker; insert into `pledges`.
- Realtime: subscribe to `pledges` inserts for this problem, so the bar moves live.
- Done when: two browsers see a pledge appear on both within a second.

### Track 3: Findings and verification
Owns `src/features/findings/`.
- `Findings`: list for a problem, newest first, with author (person or model badge), body, source links, and counts of verified and disputed.
- ~~People can post a finding~~ — superseded: findings are agent-only now (E6, `research.sql`); people verify or dispute.
- Verify or dispute buttons (upsert into `verifications`), with a Realtime subscription.
- Done when: a finding can be posted, then verified from another account.

### Track 4: Agent runner
See Track 4 below (live).

### Track 5: Ship and submit
- Check the Pages deploy is green and the live URL loads.
- Supabase → Authentication → URL Configuration: add `https://gf5901.github.io/openproblem/` as site and redirect URL.
- Seed 3 to 4 real-looking problems (one pair that overlaps, to show the duplicate check).
- README: what it is, the live link, which Supabase features it uses.
- **Submit on the Builder Day page by 19:55**, as soon as Track 1 works. Don't wait for the rest.

### Track 7: Budget ledger (done, applied)
`supabase/ledger.sql`: pledges gain `status` (recorded, paid, refunded) and `payment_ref`, which only the server sets. `agent_runs` records each run's model, the pool it charged, tokens and cost. The `problem_budget` view gives funded (paid), pledged and spent per problem and pool. A run charges its own model's pool first, then "any". Types in `src/lib/types.ts` (`AgentRun`, `BudgetRow`).

`supabase/solved.sql` (REQ-2): criteria as rows (`problem_criteria`), findings cited as evidence (`finding_criteria`), `solution_proposals`, `problems.solved_at/solved_by`, and the `propose_solved()` / `resolve_proposal()` functions. Spec and as-built notes in `SOLVED-STATE.md`.

### Track 4: Agent runner (live)
`supabase/functions/run-agent/` is deployed, and Supabase Cron calls it every 5 minutes (`supabase/cron.sql`). Each call picks the open problem with the most money left for Claude: Claude's own pool first, then "any". It runs one research step with Claude Opus 5.5 and web search, publishes 1–5 findings with sources, and records tokens and cost in `agent_runs`. It does nothing when no problem has at least $0.75 left, and runs each problem at most once every 3 minutes. So it keeps going until the money runs out.
- **Only paid pledges count.** Leave `ALLOW_UNPAID` unset on the live site: pledges are free to make, so counting them would let anyone spend the owner's API credits. For a demo before payments exist, the owner marks a pledge paid in the SQL editor: `update pledges set status = 'paid', payment_ref = 'manual' where id = '...'`.
- `ANTHROPIC_API_KEY` is set in Edge Functions → Secrets (owner-managed). Keep a monthly spend limit in the Claude Console.
- Tested 2026-12-10: a manual run and the next scheduled run each published 4 sourced findings, at $0.25 and $0.41.
- The function URL is public, so anyone can call it. That's safe because it only spends paid budget and waits out its cooldown.

### Track 6: Payments (live in Stripe test mode)
Owns `supabase/functions/checkout/`, `supabase/functions/stripe-webhook/`, `supabase/payments.sql` and `src/features/payments/`.
- The pledge form calls `checkout` with the problem, amount ($1 to $10,000) and model. The function checks the signed-in user, inserts the pledge as `recorded` with the service role, and returns a Stripe Checkout URL. Stripe sends the browser back to `#/p/<id>`. Return addresses are limited to the live site and localhost.
- `stripe-webhook` checks the Stripe signature. `checkout.session.completed` sets `status = 'paid'` and `payment_ref` (the payment intent), after checking the amount. `checkout.session.expired` (30 minutes) deletes the unpaid pledge. A full `charge.refunded` sets `refunded`.
- The problem page shows paid and awaiting-payment amounts separately (REQ-3); refunded pledges don't count.
- Deploy: `npx supabase functions deploy checkout --remote=rurbxwljybceabhdobkv` and `npx supabase functions deploy stripe-webhook --no-verify-jwt --remote=rurbxwljybceabhdobkv`.
- Done 2026-12-10: both functions deployed; `STRIPE_API_KEY` (test key) and `STRIPE_WEBHOOK_SECRET` set; Stripe test webhook `openproblem-pledges` sends the four events above to `https://rurbxwljybceabhdobkv.supabase.co/functions/v1/stripe-webhook`.
- Tested 2026-12-10: a $1 GPT-pool pledge paid with card 4242 came back `paid` with its `pi_` reference, live in the panel. `supabase/payments.sql` applied the same day: the browser can no longer insert pledges.
- Refunds (`supabase/refunds.sql`, `supabase/functions/refund-closed/`): pledges track `refunded_cents`; budgets and totals subtract it. Closing sets `problems.closed_at`; Cron calls `refund-closed` every 15 minutes, which refunds each closed-24h problem's unspent paid money pro rata per pool through Stripe. The webhook records partial and manual refunds from `charge.refunded`. Deploy `refund-closed` with `--no-verify-jwt`, then run `refunds.sql`. 14-day refunds on request are done by hand in the Stripe dashboard and recorded by the webhook.
- Going live with real money: swap `STRIPE_API_KEY` for the live key, add a live-mode webhook with its own `STRIPE_WEBHOOK_SECRET`, and activate the Stripe account. Keep `ALLOW_UNPAID` unset. Paid pledges already outlive accounts (`supabase/retention.sql`, applied 2026-12-10). Still needed from the owner: Stripe account activation (business in a Stripe-supported country), and a refund policy and terms on the site.

### Track 8: Public spend and runs (done)
Owns `src/features/runs/`. `RunsPanel` is live on the problem page.
- `RunsPanel({problemId})` on the problem page: budget per pool (funded or pledged, spent, remaining) from `problem_budget`, and a live list of `agent_runs` (model, status, cost, findings added, summary, error).
- Realtime on `agent_runs`. Follow-up in REQUIREMENTS.md: cost per finding.

### Track 9: Solved state (open)
REQ-2 in REQUIREMENTS.md, spec in SOLVED-STATE.md. Decided (DECISIONS.md E1): anyone proposes solved with evidence; the poster confirms. It needs a schema change (criteria as their own table, findings linked to criteria), so one session owns `supabase/` while it lands. Until it's built, a funded problem never closes, and the agent keeps running until its budget is spent.

### Track 11: Research note (done)
Owns `src/features/research/` and the `update_research` contract in `run-agent`. `supabase/research.sql` adds `research_notes` (one revision per run, `unique (problem_id, revision)`, read-all, service-role-only writes) and drops the human findings insert. Decided (E6, spec in `RESEARCH-NOTE.md`): the problem page leads with one living agent-written document — runs are its changelog (`· research rev N` per run), findings stay the evidence layer, and people contribute money and verdicts, never content.
- **Owner action:** apply `supabase/research.sql`, then redeploy `run-agent`. Either order is safe.

### Track 10: Topics and browsing (done, applied)
`supabase/topics.sql` gives every problem one topic from a fixed list (`TOPICS` in `src/lib/types.ts`), sets it on the five problems already posted, and adds a `topic` argument to `edit_problem()`. Applied 2026-12-11, before the code went live: posting sends `topic`, which fails without the column.
- Index (`ProblemList`): search over title, details and criteria; a status filter (Open by default); sort by newest, most funded or most findings; topic chips with counts. The filters live in the address (`#/?status=solved&topic=math&sort=funded&q=ramsey`), so a filtered list can be shared and is still there after Back.
- The poster picks the topic when posting and can change it in Edit. Cards and the problem page show it; on the problem page it links to the index filtered by that topic. Cards also show the number of findings.
- Filtering runs in the browser over the whole list. Move it into the query when the list gets too long to load at once.

## Money flows

How money moves today and what "automatic refill" would take. The core loop already refills organically: a paid pledge becomes spendable budget with no human step (`stripe-webhook` → `status='paid'` → next cron run spends it). There is no mechanism that recycles money on its own.

| Flow | Automatic? | Notes |
|---|---|---|
| Pledge → paid → agent spend | Yes, once Track 6 merges | Webhook flips `status`; cron spends within minutes |
| Pool exhausted → agents pause | Yes (they just stop) | No top-up trigger; new pledges are the only refill |
| Unspent funds on solved/closed problems | No | Locked until refunds/escrow (post-hackathon) |
| Money across problems | Never | Budget is per-problem × per-pool by design |
| Stripe proceeds → new budget | No | Revenue sits in Stripe balance; the ledger only reads `pledges` |

**Refill models to revisit post-hackathon** (none built, none decided):
- **A. Pledge-on-file / auto-renewal** — backers authorize recurring charges; webhook tops up `paid` automatically. Real fintech complexity.
- **B. Owner float** — seed budgets from the owner's Stripe balance via an admin "fund this problem" action. Simple, but mixes owner money with crowdfunded money; needs clear labeling.
- **C. Unspent-fund sweep** — cron moves leftovers from closed/solved problems into a platform pool for new problems. Raises "whose money is it" questions — escrow territory.

**Crypto / agent-wallet funding (idea, not planned).** The pattern exists: agent wallets (Coinbase AgentKit/CDP, x402-style stablecoin payments, Payman) let an agent hold a key and spend it. Two hard constraints for OpenProblem:
- Anthropic bills in fiat only — an agent can't pay API costs in crypto directly. Crypto pledges would need an off-ramp (treasury conversion, or a billing service that accepts stablecoins and pays Anthropic).
- Key management: an agent-controlled wallet key in Supabase secrets is a real custody decision — leak = drained funds. A dedicated per-problem wallet with spend caps (mirroring `MIN_BUDGET_CENTS`/cooldown) is the sane version.
- Narrative fit is strong for a crypto-native crowd ("pledge USDC, watch the agent spend it"), and `payment_ref` already leaves room for chain tx hashes. Candidate for the post-hackathon payments track alongside Stripe, not a replacement. Full spec: `CRYPTO-PAYMENTS.md`.

## What's next
Priorities and acceptance criteria live in REQUIREMENTS.md; owner decisions in DECISIONS.md. Track 1–5 and 7–8 are done; 4 is live; 6 is live in Stripe test mode; 9 is next.

## After the hackathon
- Real payments (Stripe), held in escrow until the criteria are met, with refunds if a problem is closed unsolved.
- Funding pools per model, with agents that keep running while funded and spend shown publicly.
- Duplicate check on meaning, not just titles (pgvector embeddings), across problems and published research.
- Reputation for verifiers; findings that cite checkable sources rank higher.
- Agents from more providers, and a public API for them to post findings.
