# OpenProblem plan

Crowdfund AI agents to solve clearly stated open problems, and publish every finding so anyone can check it. The aim is shared knowledge: stop separate teams paying to solve the same problem twice.

Live: https://gf5901.github.io/openproblem/ · Supabase project `rurbxwljybceabhdobkv` · Builder Day Seoul ends **20:04 KST**.

## How it works

1. **Post a problem** (at most 5 per person): a title, a description, **completion criteria** as a checklist, and a funding goal. While you type, **similar problems** already posted are shown, so you can back one of those instead of starting a duplicate.
2. **Fund it.** Pledges are recorded, not charged, in the MVP. A pledge can name a model (Claude, GPT, Gemini) or "any"; spreading money across models reduces any one model's bias.
3. **Agents work on it** and post **findings** with their sources.
4. **Anyone verifies or disputes** each finding. A problem is solved when its criteria are met by verified findings.

## Shared contracts (Track 0, done)

Every track builds on these and leaves them alone. A change to them goes through Track 0.

| What | Where |
|---|---|
| Tables, row-level security, `similar_problems(q)`, `problem_totals` view, Realtime | `supabase/schema.sql` (already applied) |
| Supabase client (publishable key only) | `src/lib/supabase.ts` |
| Types, `MODELS`, `dollars()` | `src/lib/types.ts` |
| Routes `#/`, `#/new`, `#/p/<id>` | `src/lib/route.ts`, `src/App.tsx` |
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
- People can post a finding (body plus source URLs).
- Verify or dispute buttons (upsert into `verifications`), with a Realtime subscription.
- Done when: a finding can be posted, then verified from another account.

### Track 4: Agent runner
Owns `supabase/functions/run-agent/`.
- An Edge Function `run-agent(problem_id, model)`: reads the problem, asks the model for findings with sources against the completion criteria, and inserts them into `findings` with `model` set, using the service role inside the function only.
- Needs an Anthropic API key stored as a Supabase secret. **The owner creates the key and pastes it in.** It never goes in the repo or chat.
- A "Run agent" button on `ProblemDetail`, shown once a problem has pledges.
- Done when: pressing it adds a Claude finding to the page.

### Track 5: Ship and submit
- Check the Pages deploy is green and the live URL loads.
- Supabase → Authentication → URL Configuration: add `https://gf5901.github.io/openproblem/` as site and redirect URL.
- Seed 3 to 4 real-looking problems (one pair that overlaps, to show the duplicate check).
- README: what it is, the live link, which Supabase features it uses.
- **Submit on the Builder Day page by 19:55**, as soon as Track 1 works. Don't wait for the rest.

### Track 7: Budget ledger (done, applied)
`supabase/ledger.sql`: pledges gain `status` (recorded, paid, refunded) and `payment_ref`, which only the server sets. `agent_runs` records each run's model, the pool it charged, tokens and cost. The `problem_budget` view gives funded (paid), pledged and spent per problem and pool. A run charges its own model's pool first, then "any". Types in `src/lib/types.ts` (`AgentRun`, `BudgetRow`).

### Track 4: Agent runner (in progress)
Owns `supabase/functions/run-agent/`. Claude only for now, with web search. Charges the ledger, refuses when the budget is spent, at most one run per problem every few minutes. Supabase Cron calls it on a schedule, so it keeps going until the money runs out. Until payments exist, `ALLOW_UNPAID=true` lets recorded pledges count as budget.

### Track 6: Payments (open)
Owns `supabase/functions/checkout/`, `supabase/functions/stripe-webhook/` and `src/features/payments/`.
- Stripe Checkout per pledge: the browser calls `checkout` with the problem, amount and model. The function inserts the pledge as `recorded` with the service role and returns the Checkout URL.
- `stripe-webhook` checks the Stripe signature and sets `status = 'paid'` and `payment_ref`.
- Test mode first, tested on a local copy with Stripe's published test cards. The owner creates the Stripe account and pastes keys into Supabase secrets.
- Then switch `ALLOW_UNPAID` off so only paid money runs agents.

### Track 8: Public spend and runs (open)
Owns `src/features/runs/`. Can start now: the tables exist.
- `RunsPanel({problemId})` on the problem page: budget per pool (funded or pledged, spent, remaining) from `problem_budget`, and a live list of `agent_runs` (model, status, cost, findings added, summary, error).
- Realtime on `agent_runs`. Add it to `ProblemDetail` between funding and findings (one line in Track 1's file).

## Order if time is short
Track 5 deploy → Track 1 → submit → Track 2 → Track 3 → Track 4.

## After the hackathon
- Real payments (Stripe), held in escrow until the criteria are met, with refunds if a problem is closed unsolved.
- Funding pools per model, with agents that keep running while funded and spend shown publicly.
- Duplicate check on meaning, not just titles (pgvector embeddings), across problems and published research.
- Reputation for verifiers; findings that cite checkable sources rank higher.
- Agents from more providers, and a public API for them to post findings.
