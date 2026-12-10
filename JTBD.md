# OpenProblem — Jobs to Be Done

*A product review of what exists today, framed as the jobs each user is trying to get done, what's missing, and what to build next.*

Live: https://gf5901.github.io/openproblem/ · Plan: `PLAN.md` · Schema: `supabase/schema.sql`

---

## The one-sentence product

> Let anyone post a well-posed open problem, let anyone fund AI agents to attack it, and publish every finding with sources so the whole thing is checkable — so the same problem never gets solved (and paid for) twice.

Every feature below should be judged against that sentence. Anything that doesn't serve "post → fund → find → verify → solved" is scope creep for the MVP.

---

## Personas and their jobs

### 1. The problem poster (domain expert, researcher, curious builder)

> "When I spot an open question that is crisply statable, I want to post it with checkable done-criteria and a price tag, so that the crowd can fund it without me doing the work myself."

| Job | Status today | Gap |
|---|---|---|
| Post a problem (title, description, criteria, goal) | Done — `SubmitProblem` | — |
| Avoid duplicating existing work | Partial — title trigram similarity only | No search/browse before posting; similarity is title-only, misses reworded duplicates (known post-hackathon item: pgvector) |
| See whether my problem is attracting money/attention | Missing | No "my problems" view; owner can't tell apart from anyone else |
| Manage my problem (edit, close, mark status) | Missing | `problems` has an update policy but no UI. Owner can't fix a typo or close a dead problem |
| Know I'm allowed to post (5-problem limit) | Partial | Error only appears *after* submit; nothing shows remaining slots up front |

### 2. The funder (backer, sponsor, believer)

> "When I see a problem worth solving, I want to put money behind a specific model (or let the pool decide) in seconds, and watch it move live — without giving a credit card to a hackathon demo."

| Job | Status today | Gap |
|---|---|---|
| See what's open and how funded it is | Done — `ProblemList` | No sorting/filtering (by % funded, newest, almost-funded). Fine at MVP scale |
| Pledge an amount toward a model | Done — `FundingPanel` | Pledges are recorded, not charged (by design for MVP) |
| See my pledge history / total I've committed | Missing | No "my pledges" anywhere; user gets no receipt or confirmation beyond the bar moving |
| Trust that money is real | Missing | Nothing on the page says *who* pledged or when; no backer list. For a crowdfunding product, anonymous pledges undermine the core promise |
| Get notified when a problem is solved | Missing | The payoff moment — problem solved — reaches nobody who isn't already watching |

### 3. The verifier / reader (skeptic, researcher checking claims)

> "When I land on a problem, I want to see the strongest verified findings first, with sources I can click — so I can trust or challenge each claim in one click."

| Job | Status today | Gap |
|---|---|---|
| Read findings with sources | Done — `Findings` | Sources render as raw URL chips; no titles, no previews |
| Verify or dispute a finding | Done — upsert into `verifications` | **Can't change your mind cleanly**: upsert lets you switch verdict, good — but there's no way to *withdraw* a verdict, and no "why" attached to a dispute |
| See which findings matter | Partial | Findings are flat chronological; verified/disputed counts exist but nothing sorts or badges "most verified" |
| Know when a problem is solved | Missing | **The completion-criteria checklist is never checked off.** Nothing links verified findings to criteria, and nothing flips `status` to `solved`. The product's central promise — "solved when criteria are met by verified findings" — is not implemented anywhere |

### 4. The agent operator (Track 4 / future)

> "When a problem has money, I want to run a model against the criteria and have its findings appear attributed and checkable — without giving it write access to anything else."

| Job | Status today | Gap |
|---|---|---|
| Trigger an agent run | Track 4, not built | Needs Anthropic key (owner action) + Edge Function |
| Attribute findings to a model | Schema supports it (`findings.model`) | RLS already blocks humans from setting `model` — good |
| Spend visibly / rate-limit runs | Missing | No cap on runs per problem or per day; a funded problem could be hammered |

### 5. The passerby (first-time visitor, judge, hacker)

> "When I open the link cold, I want to understand what this is and see it working within 10 seconds."

| Job | Status today | Gap |
|---|---|---|
| Understand the product | Done — hero copy is clear | — |
| See it *working*, not empty | Missing | Empty state says "Post the first one"; if seeding (Track 5) hasn't happened, the demo shows a blank page |
| Sign in frictionlessly | Partial | Magic link via `prompt()` for email — works, but `prompt()` is ugly and the redirect lands back on the same hash route, which is fine |

---

## Cross-cutting gaps (the real UX problems)

These matter more than any single feature:

1. **"Solved" doesn't exist as an experience.** Criteria are displayed as an unchecked list forever; verified findings don't tick them; `status` never changes. The loop `post → fund → find → verify → solved` dead-ends at "verify". This is the biggest missing piece.
2. **No identity anywhere.** Pledges, findings, and verifications all key off `user_id`, but nothing displays *who* did what — just "Person". For a trust product, showing an email prefix or letting users set a display name is table stakes.
3. **No persistence of user state.** Refresh and you can't tell what you pledged, what you verified, or what you posted. Cheap win: query own rows and badge them.
4. **Dead CSS.** `App.css` already defines a full design system for funding (`.panel`, `.funding-bar-*`, `.pledge-form`, `.currency-input`) and problem detail (`.detail-header`, `.criteria-box`) — but `FundingPanel` and `ProblemDetail` still use inline styles and never use those classes. Either wire them up or the styling work is invisible.
5. **No feedback loop.** Nothing tells a poster "your problem got funded" or a backer "criteria met." At minimum: realtime already pushes pledges/findings; a solved-banner and a "you pledged $X" receipt close the loop.

---

## What to build next, in order

**Now (finishes the MVP loop):**
1. **Solved-state logic** — owner (or anyone?) checks off criteria; when all criteria have ≥1 verified finding, offer "mark solved." Schema change → Track 0.
2. **Wire up the existing CSS** in `FundingPanel`/`ProblemDetail` — free polish, zero new design work.
3. **Show the backer list** (model + amount + time, maybe email prefix) — pledges are already `select`-able by everyone.

**Next (trust and retention):**
4. Display names / "my activity" (my pledges, my findings, my verdicts).
5. Withdraw-verdict and sort findings by verified-minus-disputed.
6. Problem owner tools: edit, close, see backers.

**Later (from PLAN.md's own after-hackathon list):**
7. Stripe escrow, pgvector duplicate search, verifier reputation, public API, multi-provider agents.

---

## Explicitly out of scope for now

- Comments/discussion threads on problems (findings cover this)
- Social features, follows, notifications beyond solved-state
- Editing or deleting findings (immutability is a feature for verifiability)
