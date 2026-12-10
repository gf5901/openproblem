# OpenProblem — Decision Sheet

*Owner decisions needed to move the product forward. Each option is weighed on the same criteria. Build effort is deliberately not a criterion — these are product calls, not scheduling calls.*

Criteria: **Safety** (does it close the risk / what's left) · **UX** (what people see and do) · **Privacy** (what leaves the system, to whom) · **Short vs long term** (stopgap vs end state, undoable?) · **Reliability** (how it fails, dependencies) · **Upkeep** (what breaks when things change) · **Running cost** (money/month) · **Speed to ship** (gates other than our work).

Verified against code at `7cb829c`: `verifications` has insert+update only (no delete — retraction needs Track 0); `problems` update policy is owner-only; `pledges.status` is server-set only; `run-agent` is Claude-only with a 3-min cooldown; `ALLOW_UNPAID` is unset on the live function, so only paid pledges fund agents; recorded pledges show in totals but spend nothing. (Corrected after `7cb829c`: an earlier version of this line said recorded pledges fund agents.)

---

## E1 · Who marks a problem solved?

**Context.** `status='solved'` is unreachable today. The agent *claims* `criteria_met` in `agent_runs.summary`, but that's a model assertion — it can't count. Human-verified findings are the only evidence that should count. The question is who flips the switch once every criterion has verified backing.

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. Poster confirms** — anyone can propose "solved" with evidence links; owner clicks confirm | Strong: human judgment on both ends | OK: adds a step for the poster; backers wait on one person | Not affected | End state: matches "owner controls their problem" | Strong: no new machinery | Low | $0 | Fast |
| **B. Any verifier marks it** — first authenticated user to propose solved flips it | Weak: one account can close any problem; a malicious or mistaken click ends fundraising and agent runs | Strong: zero friction, instant resolution | Not affected | Stopgap: hard to undo gracefully once runs stop | Medium: depends on proposal being visible/reversible | Low | $0 | Fastest |
| **C. Automatic** — DB trigger flips to solved when every criterion has a verified finding | Medium: removes human error but also removes human judgment; a bad verification cascade auto-closes | Strong: magic, no waiting | Not affected | Long-term elegant, but criteria↔finding mapping is the hard part | Weak: trigger correctness is subtle; mapping errors silent | High: mapping schema + trigger + tests | $0 | Slowest |
| **D. Verification quorum** — N distinct verifiers must confirm solved | Strong: sybil-resistant-ish, but N is arbitrary | Weak: adds a second voting layer on top of per-finding verdicts | Not affected | End state for a real marketplace | Medium: vote UI + rules | Medium | $0 | Slow |

**Recommendation: A — poster confirms, anyone can propose.**

**Decided 2026-12-10: A.**

It keeps the product's core promise (human verification decides) while giving the poster ownership of their project — consistent with owner-only edit/close (REQ-6). B is faster but lets any single account kill a funded problem; C automates the part that's hardest to get right (criteria↔finding mapping) and removes the judgment call that makes verification meaningful. D is the right answer at scale, not at MVP.

**Left after:** a determined owner can still refuse to confirm a legitimately-solved problem. Acceptable — it's their project; the public proposal + evidence stays visible as pressure.

**Rejected:** B (one-click close is too easy to abuse or fat-finger), C (automates the subtlest logic in the product), D (premature — needs identity/reputation first, see E4).

**Owner input needed:** confirm A, or pick B if you want zero-friction resolution for the demo.

---

## E2 · What gets built next?

**Context.** P0 list from REQUIREMENTS.md: REQ-1 RunsPanel (public budget + live agent runs — Track 8, all backend ready), REQ-2 solved state (needs E1 first + Track 0 schema), REQ-3 pledge-status honesty (small). The design-system pass is in flight and will touch the same feature files.

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. RunsPanel first** | Strong: makes the ledger visible — the differentiator | Strong: biggest visible payoff; live runs are the best demo content | Not affected: data already public | End state: it's the product, not a stopgap | Strong: read-only UI over existing tables | Low | $0 | No external gates |
| **B. Solved-state first** | Strong: closes the loop | Medium: invisible until there's verified-finding volume to map | Not affected | End state | Medium: needs E1 + schema design | Medium | $0 | Blocked on E1 decision |
| **C. Pledge-status honesty first** | Medium: prevents a confusing cutover later | Medium: small visible fix | Not affected | Stopgap→end state: required before Stripe regardless | Strong | Low | $0 | Fast |
| **D. Wait for design pass, then all three** | Weak: leaves the differentiator invisible longer | Weak: demo stays weaker | Not affected | N/A | N/A | N/A | $0 | Gated on another session's merge |

**Recommendation: A — RunsPanel first, then C folded in, then B once E1 is decided.**

**Decided 2026-12-10: A.** (RunsPanel already in progress in `openproblem-track8-runs` worktree)

RunsPanel is the only P0 item whose entire backend already exists (tables, view, RLS, Realtime) — it converts the product's best idea into something visible. Pledge-status honesty (C) is small enough to ride along in the same FundingPanel pass and must land before Track 6 anyway. Solved-state (B) is blocked on the E1 decision and on criteria↔finding mapping design — doing it first stalls the visible wins.

**Left after:** solved-state remains the last unbuilt piece of the core loop; until it lands the product can fund and verify but never resolve.

**Rejected:** B-first (blocked on E1, slower to visible value), D (serializing on the design session wastes the window; RunsPanel can be built on the new components once they land, or alongside).

**Owner input needed:** none beyond E1 — unless you'd rather I write the Track 8 spec for whoever picks it up.

---

## E3 · What do we do about gpt/gemini pledge pools?

**Context.** Pledges can target `gpt` and `gemini`, and `problem_budget` tracks them — but `run-agent` only runs Claude. Money pledged to those pools currently sits unspent, and will keep doing so until multi-model agents exist (P2/REQ-8).

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. Honest labeling** — pools show "no agent yet"; pledges still allowed | Medium: money sits idle but visibly | OK: clear expectation; some funders may feel baited | Not affected | Stopgap: honest now, multi-model later | Strong | Low | $0 | Fast |
| **B. Restrict picker to claude + any** | Strong: no idle money | Strong: no false promises | Not affected | Stopgap: removes the "spread across models reduces bias" pitch from PLAN | Strong | Low | $0 | Fastest |
| **C. Build gpt/gemini runners now** | Strong: pools become real | Strong: delivers the multi-model diversity pitch | Not affected: same public-data pattern | End state | Medium: 2 more model integrations, prompt tuning per model | Medium: per-model quirks | API costs per run | External gate: needs OpenAI/Google keys from owner |
| **D. Auto-route non-Claude pledges to Claude** | Weak: breaks the per-model budget accounting the ledger is built on | Weak: funder thinks they bought GPT, gets Claude | Not affected | Confusing end state | Weak: pool semantics break | High | $0 | Fast but wrong |

**Recommendation: A — honest labeling now; C post-hackathon when keys exist.**

**Decided 2026-12-10: A.**

The whole product pitch is radical transparency — silently idle pools or rerouted money both betray it. Labeling costs nothing and preserves the multi-model roadmap. B is defensible if you want to simplify the demo, but it surrenders the "spread across models" story that PLAN.md leads with.

**Left after:** gpt/gemini pools remain unspendable until REQ-8; the UI must keep saying so.

**Rejected:** B (kills a differentiating pitch for marginal simplicity), C-now (blocked on owner API keys + real cost per run before payments exist), D (corrupts the ledger semantics).

**Owner input needed:** confirm A; if demo simplicity matters more than the multi-model story, pick B instead — it's a one-line picker change.

---

## E4 · Identity: how do users appear?

**Context.** Every pledge, finding, and verdict keys off `user_id` but renders as "Person". For a trust product, "who verified this" is the product. Options range from zero-schema email-prefix labels to a full profiles system.

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. Email-prefix display names** — derive `alice` from `alice@x.com`, show everywhere | Medium: pseudonymous but stable; links activity across sessions | Strong: instant identity, zero setup | OK: leaks email local-part publicly — mild, common practice | End state is fine; profiles can layer on later | Strong: no new tables | Low | $0 | Fast |
| **B. Profiles table + editable names** | Strong: proper identity layer | Strong: best UX eventually | Same exposure, user-controlled | End state | Medium: new table, RLS, UI | Medium | $0 | Needs Track 0 schema |
| **C. Stay anonymous ("Person")** | Weak: unverifiable community, easy to sock-puppet verdicts | Weak: backer list and reputation impossible | Strongest privacy | Dead end: blocks reputation forever | N/A | N/A | $0 | N/A |
| **D. Random per-session aliases** | Weak: identity resets, worse than Person | Weak: confusing | Strong | Confusing end state | Medium | Medium | $0 | Fast but bad |

**Recommendation: A now, B when reputation matters.**

**Decided 2026-12-10: A.**

Email-prefix gives every user a stable public identity with zero schema changes — enough for "who pledged/verified/found this" and the backer list (REQ-5). It's also the standard pattern (old Reddit, early GitHub). B is the right end state but shouldn't block MVP; it slots in later without breaking A. C makes the verification layer meaningless — anonymous verdicts can't build the trust the product sells.

**Left after:** email local-parts are public (e.g., `gf5901`); users with identifying emails should know this — one line of copy near sign-in. No avatars, no profiles, no reputation yet.

**Rejected:** C (anonymous verification can't support the trust model), D (worse than status quo), B-now (schema + UI cost before it's needed; A doesn't preclude it).

**Owner input needed:** confirm A — specifically that exposing email local-parts publicly is acceptable. If not, the fallback is B with private-by-default names.

---

## E5 · Agent-finding flood: how should findings scale?

**Context.** Each funded problem can produce 1–5 Claude findings every ~3 minutes — up to ~1,000/day/problem. Human verification can't keep pace; flat chronological order drowns signal in agent output.

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. Verified-first sort + agent badge** — net verdicts desc, unverified agent findings collapsed/batched | Strong: signal surfaces regardless of volume | Strong: readers see what humans confirmed first | Not affected | End state | Strong | Low | $0 | Fast |
| **B. Cap agent findings per run / per day** — e.g. max N unverified agent findings shown | Medium: hides data; agents keep publishing | OK: cleaner page, but "missing" findings erode the all-public promise | Not affected | Stopgap | Medium: cap logic + "show all" escape | Low | $0 | Fast |
| **C. Require human verification before agent findings display** | Weak: defeats autonomous publishing; findings table is the public record | Weak: empty-looking pages until verified | Not affected | Confusing end state | Medium | Medium | $0 | Medium |
| **D. Separate "agent output" tab/section** — findings split human vs agent | Medium: clean separation but fragments the conversation around a problem | OK: clear, but a verified agent finding lives away from its context | Not affected | OK end state | Strong | Low | $0 | Fast |

**Recommendation: A — verified-first sort with visual batching of unverified agent findings.**

**Decided 2026-12-10: A.**

It directly serves the product's thesis: human verification is what turns agent output into knowledge, so the UI should rank by exactly that. B's caps contradict "publish everything" — the public record should be complete even if collapsed by default. C hides the agent's work entirely until humans catch up, which at 1,000 findings/day means the page looks dead. D is a reasonable complement later, not a replacement — findings about the same problem belong in one list.

**Left after:** sorting needs the verdict counts already computed in `Findings.tsx`; batching unverified agent runs (e.g., "12 findings from Claude's last 3 runs — expand") is the main new UI piece. Verdict retraction (delete policy) is a Track 0 prerequisite for full REQ-4.

**Rejected:** B (caps violate publish-everything), C (hides the product's output), D-alone (fragments context; fine as an addition later).

**Owner input needed:** none — this is the clear product call. Flagging in case you want D's split view *in addition*.

---

## E6 · Research artifact: feed of findings or one shared document?

**Context.** Each run published 1–5 standalone findings, so a problem page read as a feed of run outputs — disjointed and repetitive, since each run reconstructed intent from the last 25 findings. The owner's call: the page should feel like an organized research collaboration (a Polymath project, a lab notebook), with runs contributing to shared notes.

| Option | Safety | UX | Privacy | Short vs long | Reliability | Upkeep | Cost | Speed |
|---|---|---|---|---|---|---|---|---|
| **A. Living research document, runs are revisions** — agents maintain one note; findings stay the evidence layer | Strong: revision history keeps everything; findings still the checkable unit | Strong: page reads as a project, not a feed | Not affected | End state: the doc is also the agents' working memory and multi-agent coordination point | Strong: note insert non-fatal, findings still land | Low: one table + tool schema | Slightly more output tokens per run (re-emits the doc) | Fast |
| **B. Structured sections per criterion** — fixed slots agents fill in | Strong: predictable | OK: tidier but mechanical; loses the "manuscript" feel | Not affected | Stopgap: hard to represent dead ends, plans, narrative | Strong | Medium: rigid schema | Same | Fast |
| **C. Keep the feed, just reword the UI** | Weak: doesn't fix scattershot runs | Weak: cosmetic | Not affected | Dead end | Strong | None | $0 | Fastest |

**Decided 2026-12-10: A — free-form document with guidance; humans never edit or contribute content (verify/dispute only).**

The document gives runs continuity (the plan survives between runs) and is the natural coordination medium when gpt/gemini agents arrive — they'd revise the same note. Keeping humans out of the content entirely (no posted findings, no edits) protects the work from derailment; their channels are money and verdicts. A pledge-attached suggestion is the one steering channel to add later.

**Left after:** revision browsing/diffs is UI for later (data is kept); note re-emission costs some output tokens per run — bounded by the ~1,200-word guidance.

**Rejected:** B (too rigid for real research; sections can still emerge inside a free-form doc), C (leaves the core weakness in place).

**Spec:** `RESEARCH-NOTE.md` — implemented on branch `research-notes`.

---

## Summary

| # | Decision | Recommendation | Needs from owner |
|---|---|---|---|
| E1 | Who marks solved | Poster confirms; anyone can propose with evidence | Confirm, or choose zero-friction B |
| E2 | Build next | RunsPanel → pledge-status honesty → solved-state (after E1) | Nothing; E1 unblocks REQ-2 |
| E3 | gpt/gemini pools | Honest "no agent yet" labels; multi-model post-hackathon | Confirm, or pick picker-restriction B |
| E4 | Identity | Email-prefix names now; profiles table later | Confirm email local-parts may be public |
| E5 | Finding flood | Verified-first sort + batch unverified agent findings | Nothing |
| E6 | Research artifact | One living agent-written document; runs are revisions; humans never contribute content | Apply `research.sql`, redeploy `run-agent` |

*All six decided 2026-12-10 per recommendations: E1-A, E2-A, E3-A, E4-A, E5-A, E6-A.*
