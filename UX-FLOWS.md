# OpenProblem — User Experience Flows

*Companion to `JTBD.md`. For each persona: the jobs, the end-to-end flows the product must support, the edge cases that will bite us, and the acceptance criteria for "done." Written against the code as of commit `6ed51bc` + the in-flight design pass.*

---

## Product loop (the spine everything hangs on)

```
post problem → fund it → agents research → findings published → humans verify
     ↑                                                            │
     └──────────── solved when every criterion has a verified finding ────────────┘
```

Every flow below either feeds this loop or removes a reason someone would drop out of it.

---

## Flow 1 — First-time visitor → understands the product in 10 seconds

**Job:** "What is this and is it real?"

| Step | What should happen | Today |
|---|---|---|
| Land on `#/` | Hero explains post → fund → agents → verify in one glance | Done (hero copy) |
| See live problems | Cards show raised/goal/backers, sorted meaningfully | Done, but empty-state is the likely first impression until seeding lands |
| Click a problem | Detail page shows description, criteria, funding, findings, agent runs | Partial — runs panel (Track 8) not built yet |
| Try to interact | Sign-in prompt appears at the moment of intent, not upfront | Done (inline auth) |

**Edge cases**
- Empty database → the demo *is* the empty state. Track 5 seeding is load-bearing for the pitch, not cosmetic.
- Slow Supabase → every section loads independently; a hung `problem_totals` shouldn't blank the page. (Currently list waits on both queries.)

**Acceptance criteria**
- A cold visitor can explain the product back after one screen.
- With seeded data, every section on a problem page has content.

---

## Flow 2 — Problem poster: draft → publish → watch it get funded

**Job:** "Turn a question I have into a funded research project without doing the research."

| Step | What should happen | Today |
|---|---|---|
| Start at `#/new` | Clear form: title, details, done-when criteria, goal | Done |
| Type title | Similar problems surface as "fund this instead" | Done — trigram on title only |
| Hit 5-problem limit | Know *before* writing, not after submit | Gap — error only post-submit |
| Publish | Land on own problem page, see it live | Done |
| Return later | Find "my problems," see funding/findings accumulate | **Gap — no owner view at all** |
| Fix a typo / close it | Edit or close own problem | **Gap — update policy exists, no UI** |

**Edge cases**
- Title similar to existing but not identical → user posts a near-duplicate anyway. Acceptable for MVP; pgvector is the post-hackathon answer.
- Criteria that are unverifiable ("solve world hunger") → nothing stops posting. A gentle warning ("each criterion should be checkable by a source") is cheap UX.
- Owner abandons problem → stays `open` forever, agents keep spending pledges. Needs owner "pause/close" at minimum.

**Acceptance criteria**
- Owner can see all their problems and their funding status in one place.
- Owner can edit description/criteria and close a problem.
- Posting a 6th problem is prevented with a clear message *before* submit.

---

## Flow 3 — Funder: discover → pledge → watch agents spend it

**Job:** "Put money behind a model I trust (or let the pool decide) and see it become findings."

| Step | What should happen | Today |
|---|---|---|
| Browse `#/` | See what's open, % funded, momentum | Done |
| Open problem | See goal, backers, per-model split | Done |
| Pledge | Amount + model picker, one click | Done |
| Know pledge state | "Recorded" vs "paid" vs "refunded" — honest about not being charged yet | **Gap — UI doesn't distinguish; `ALLOW_UNPAID` makes recorded pledges count as budget, which is confusing** |
| Watch it work | Live bar, then live agent runs: model, status, cost, findings added | Funding live ✓; **runs panel is Track 8, not built** |
| See the payoff | Findings appear attributed to the model they paid for | Done once agents run |
| Get resolution | Problem solved → know what happens to my pledge | **Gap — no solved flow, no refund/escrow story** |

**Edge cases**
- Pledge on a problem whose budget is already spent → accepted silently, never spent. Should warn ("this problem's agent budget is exhausted").
- Pledge toward `gpt`/`gemini` pools → only Claude runs today; that money sits idle. UI should say "Claude only for now" or Track 4 must add models.
- Two people pledge simultaneously → realtime handles it; verify dedupe holds under load.
- Refund request → doesn't exist; post-hackathon escrow. Until then, "recorded, not charged" copy must stay prominent.

**Acceptance criteria**
- Every pledge visibly states its status (recorded/paid) and what it will fund.
- Problem page shows budget per pool: pledged, spent, remaining — the public ledger is the product's differentiator, it must be visible.
- Agent runs stream live: running → done/failed with cost and findings count.

---

## Flow 4 — Verifier: read claims → check sources → cast verdict

**Job:** "Decide what to believe, cheaply, and leave a public record of why."

| Step | What should happen | Today |
|---|---|---|
| Read a finding | Body + clickable sources + author badge (person/model) | Done |
| Judge it | Verify or dispute in one click | Done |
| Change mind | Switch verdict | Done (upsert) |
| Withdraw verdict | Take it back entirely | **Gap — no delete path in UI** |
| Explain a dispute | Say *why* — a dispute with no reason is noise | **Gap — verdicts carry no comment** |
| Find what matters | Sort/filter by net verdicts; "most verified first" | **Gap — flat chronological only** |
| See problem resolution | Criteria met by verified findings → solved | **Gap — the central promise is unimplemented** |

**Edge cases**
- Agent findings arrive in bulk (1–5 per run, every 3 min) → the list will be flooded with unverified Claude claims. Needs: collapse agent findings, sort verified-first, or batch-verify UX. This is the biggest near-term UX risk.
- Dispute wars → two users verify/dispute the same finding repeatedly. `verifications` is one-verdict-per-user so counts stay sane, but ordering by recency-of-verdict vs net score matters.
- Source link rot / non-URL sources → chips render raw text; acceptable.
- Self-verification → poster can verify findings on own problem. Should the owner be allowed? Probably, but flag it.

**Acceptance criteria**
- Findings sort by credibility (verified − disputed), not just time.
- A dispute can carry an optional reason.
- Users can retract a verdict.
- Verified findings visibly map to the criteria they satisfy.

---

## Flow 5 — Agent operator: funded problem → autonomous research → public findings

**Job:** "Turn pooled money into published, checkable research without babysitting."

| Step | What should happen | Today |
|---|---|---|
| Trigger | Cron calls `run-agent` on a schedule; picks best-funded open problem | Built (`run-agent`, `cron.sql`) |
| Budget guard | Refuses when pool < $0.75, cooldown 3 min/problem | Built |
| Charge ledger | Costs recorded per run: tokens, searches, pool charged | Built |
| Publish | Findings inserted with `model='claude'`, sources required | Built |
| Report | Summary + `criteria_met` claim stored on the run | Built — but `criteria_met` is only *claimed* by the model; nothing verifies it |
| Fail visibly | `status='failed'` + error shown | Data exists; **UI (Track 8) pending** |

**Edge cases**
- `criteria_met` hallucination → agent claims a criterion is met; humans must still verify findings. Solved-state must require *verified findings*, never the agent's say-so.
- Run fails mid-way → partial findings? Code inserts findings only on success path; failed runs publish nothing. Good.
- Budget exhausted mid-problem → runs stop silently. Backers should see "agent budget exhausted" state, not just a frozen page.
- Model refusal → recorded as failed run with error. Visible = trustworthy.
- Only Claude runs → gpt/gemini pools accumulate unspent. Either multi-model agents (post-hackathon) or UI honesty about it.

**Acceptance criteria**
- Every run is publicly visible with cost — spend transparency is the pitch.
- Agent findings are visually distinct and never auto-verify anything.
- "No budget left" and "cooldown" states are legible to visitors.

---

## Flow 6 — Payment (Track 6, upcoming)

**Job:** "Convert a recorded pledge into real money safely."

| Step | What should happen |
|---|---|
| Pledge | Checkout redirect instead of silent record |
| Webhook | `status='paid'` set server-side only (already enforced in ledger.sql — browser can't set it) |
| Abandon checkout | Pledge stays `recorded`; UI must show "not yet paid" |
| Refund/close unsolved | Post-hackathon escrow; for now, honest "recorded, not charged" copy |

**UX landmines**
- `ALLOW_UNPAID=true` means recorded pledges currently *fund agents*. When payments switch on, budgets will appear to shrink — needs a clear "pledged vs paid" split in the UI *before* Stripe lands, or backers will think their money vanished.
- Stripe Checkout redirect loses hash-route context → return URL must restore `#/p/<id>`.

---

## Cross-cutting UX principles for this product

1. **Radical legibility of money.** Pledged, paid, spent, remaining — per pool, per problem, always visible. This is the differentiator; burying it kills the pitch.
2. **Agent output is a claim, not a fact.** Model badge, unverified-by-default, sorted below human-verified findings. The product's credibility *is* the verification layer.
3. **Live without noise.** Realtime everywhere, but motion is calm (design system already commits to this). A pledge pulse, not a confetti cannon.
4. **Honest states over happy paths.** "Recorded, not charged," "agent budget exhausted," "run failed," "criteria claimed but unverified" — every degraded state needs words, not a spinner forever.
5. **Identity is minimal but real.** Email-prefix display names beat "Person"; full profiles are out of scope.

---

## Prioritized gap list (feeds the backlog)

| # | Gap | Persona hurt | Effort | Depends on |
|---|---|---|---|---|
| 1 | Solved-state: criteria ↔ verified findings, `status='solved'` | Everyone — the loop never closes | M | Track 0 schema + ProblemDetail UI |
| 2 | RunsPanel: public budget + live agent runs (Track 8) | Funder, passerby | S-M | Tables exist; one-line mount in ProblemDetail |
| 3 | Pledge status UI: recorded vs paid, warned on exhausted budget | Funder | S | ledger.sql exists |
| 4 | Findings ranking: verified-first sort, retraction, dispute reason | Verifier | S-M | — |
| 5 | Agent-flood management: batch/collapse Claude findings | Verifier | M | #4 |
| 6 | Owner tools: my problems, edit, close, backer list | Poster | M | — |
| 7 | Display names (email prefix) everywhere | All | S | — |
| 8 | Stripe checkout + webhook (Track 6) | Funder | M | Owner: Stripe keys |
| 9 | Multi-model agents for gpt/gemini pools | Funder | L | Track 4 extension |
| 10 | pgvector duplicate detection | Poster | M | Post-hackathon per PLAN |
