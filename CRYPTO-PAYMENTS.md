# Spec — Crypto pledges (candidate, post-hackathon)

*How a backer could pay a pledge in stablecoins and have it flip to `paid` — the same ledger Stripe uses. Sibling to Track 6, not a replacement. Decisions from PLAN.md "Money flows" and DECISIONS.md apply.*

**Status: idea, not scheduled.** Depends on Track 6 patterns (checkout function, webhook-equivalent, `status='paid'` + `payment_ref`) and on the owner having a crypto treasury. Do not build until Stripe payments prove the loop.

---

## 1. The shape

```
Pledger picks amount + model pool on problem page
  → "Pay with crypto" → Edge Function `crypto-checkout`
  → returns a unique deposit address + exact amount (USDC)
Pledger sends USDC from their wallet
  → watcher (cron Edge Function) sees the transfer
  → verifies amount, confirmations, address→pledge binding
  → pledges.status='paid', payment_ref='<tx_hash>:<chain>'
  → run-agent spends it on the next cron tick — no human step
```

Everything downstream is already built: `paid` pledges fund agents automatically. Crypto is just a second rail into the same ledger.

## 2. Key design decisions

### 2.1 One deposit address per pledge — not one treasury address

A shared address can't attribute payments: two people sending $10 to the same address is ambiguous (amount+timing heuristics are fragile and exploitable). Each pledge gets a **unique deposit address** derived from the owner's treasury key (BIP-32 HD derivation, e.g. index = pledge id hash) or issued by a custody provider (Coinbase CDP / AgentKit wallet addresses). Sweep funds to treasury periodically.

- `pledges` gains `crypto_address text` and `crypto_chain text` (set at checkout, server-side).
- Underpayment/overpayment: exact-amount invoicing — the UI tells the user "send exactly 10.00 USDC"; watcher accepts ≥ expected within a tolerance, flags the rest.

### 2.2 What to accept at MVP

**USDC only, on Base or Ethereum.** Reasons: stable = no price oracle needed, deep liquidity, cheap L2 fees (Base ~$0.01 vs mainnet dollars), and `payment_ref` stores the tx hash. BTC/ETH/sollater can come later — each adds volatility/oracle complexity for no MVP gain.

### 2.3 How payment is detected — three options

| Option | How | Pros | Cons |
|---|---|---|---|
| **A. Watcher cron** (recommended) | Supabase Cron → Edge Function polls chain RPC for transfers to known deposit addresses; on match, mark paid | Fully automatic, matches Stripe webhook pattern; no user action after sending | Needs an RPC endpoint (Alchemy/QuickNode/Ankr free tier works); watcher must handle reorgs (wait N confirmations) |
| **B. User confirms** | "I've paid" button → function checks that address's tx history | Zero infra, simplest | Relies on user honesty to click; bad UX if they forget; still needs the same chain query |
| **C. Payment processor** | Coinbase Commerce / NOWPayments / BTCPay Server issues invoices, calls webhook | Handles confirmations, underpayment, multiple coins | Third party takes a cut + sees all flow; webhook semantics differ per provider; less "self-sovereign" story |

Recommend **A**, with B's "I've paid, check now" button as a UX nicety on top (same code path, just triggered early).

### 2.4 Confirmations and finality

Base finality is fast (~2s to soft, L1 batch for hard). Watcher marks `paid` after **~15 confirmations** (or an L1 batch proof) — balances speed vs reorg risk. Failed/underpaid transfers: leave pledge `recorded`, surface "payment seen but insufficient — send the remainder or contact…" (no support channel yet; MVP: show expected vs received on the pledge).

### 2.5 Where the money goes — the off-ramp problem

Crypto sits in the treasury wallet; **Anthropic only bills fiat.** Options, in order of sanity:

1. **Periodic manual conversion** — owner swaps USDC→USD off-ramp (Coinbase, Kraken) and pays the Anthropic bill from the console. Works at MVP volumes; documented as manual.
2. **Treasury service** — Coinbase CDP treasury / Fireblocks converts on a schedule. Post-hackathon.
3. **Never convert per-pledge** — the ledger tracks *obligations* in USD cents regardless of rail; conversion is a treasury concern, not a ledger concern. **This is the right separation: `pledges.amount_cents` stays fiat-denominated; crypto is just how the fiat-equivalent arrives.**

### 2.6 The "agent pays for itself" end state

The full vision — agent wallet that autonomously pays its own API bills — needs x402-style machine payments or a billing intermediary, and Anthropic doesn't accept crypto. Honest MVP-adjacent version: **the agent's budget is denominated in the same unit pledgers see; the wallet is treasury infrastructure, not agent autonomy.** Agent-controlled spending keys are a later, separate decision (spend caps mandatory).

## 3. Schema deltas (Track 0, when built)

```sql
alter table public.pledges
  add column crypto_address text,
  add column crypto_chain text,
  add column crypto_tx text;          -- tx hash once seen
-- status stays recorded/paid/refunded; payment_ref stores '<chain>:<tx_hash>'
```

- `crypto-checkout` Edge Function: creates pledge (`recorded`) + derives address, returns `{address, amount, chain}`.
- `crypto-watch` Edge Function (cron, every 5 min): scans deposit addresses, verifies, updates `paid` + `payment_ref`.
- RLS unchanged — same insert/update paths as Stripe checkout (service role writes).

## 4. Security notes

- **Treasury key in Supabase secrets** — same trust level as `ANTHROPIC_API_KEY` and Stripe secret. Leak = all un-swept deposits gone. Sweep frequently to cold storage.
- **Address derivation must be non-custodial-by-convention**: derive per-pledge addresses from an HD seed; never reuse; the watcher only *reads* — it cannot move funds.
- **Replay**: `payment_ref` unique per tx; watcher must not double-mark (tx hash PK-ish check).
- **Scam surface**: users must verify the displayed address on the *right* chain — show chain logo + full address + copy button; a wrong-chain send is unrecoverable.

## 5. UX surfaces (when built)

- Pledge form gains "Pay with crypto" alongside card (Track 6 decides the split).
- Pending state: "Send exactly 10.00 USDC on Base to `0x…`" + tx-status line that flips to paid live (Realtime on `pledges` already exists).
- Budget panel unchanged — `paid` is `paid` regardless of rail. Optionally a small "paid in USDC" marker via `payment_ref` prefix.

## 6. Build order (when scheduled)

1. Owner: create treasury HD wallet, fund gas, store seed in Supabase secrets; pick RPC provider.
2. Track 0: `pledges` columns above.
3. `crypto-checkout` + `crypto-watch` functions; test on Base Sepolia first.
4. UI: payment-method choice + pending-payment state.
5. Mainnet with small limits; document sweep procedure.
