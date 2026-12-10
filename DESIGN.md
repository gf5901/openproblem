# OpenProblem Design Style Guide

> **Aesthetic Direction:** **Vice Minimalism** — the warm twilight atmosphere of Miami / Leonida (sunset flamingo, golden-hour peach, Biscayne cyan, deep indigo-plum dusk) distilled into a calm, high-signal interface for scientific crowdfunding and open verification.

---

## 1. Design Principles

1. **Twilight, not arcade.** Borrow GTA 6's *atmospheric color harmony*—humid sunset gradients against deep twilight silhouettes—never 1980s neon clutter, heavy chrome, scanlines, or glowing text.
2. **The 90 / 8 / 2 Color Rule.** Roughly **90%** of every viewport is quiet canvas and tonal surfaces, **8%** is crisp typography and 1px hairline structure, and **2%** is vivid Vice color reserved for funding progress, model attribution, and primary actions.
3. **Research-grade legibility first.** OpenProblem is a reading and verification tool. Generous whitespace, comfortable line lengths, and tabular numerals let dense findings and funding breakdowns breathe.
4. **Live feels calm.** Funding totals and findings update in real time via Supabase Realtime. Motion should feel like cruising at dusk—smooth, confident deceleration—never jumpy or distracting.

---

## 2. Color System

OpenProblem is **dark-first** (*Vice Twilight*) with a full **light counterpart** (*Coastal Daylight*). All text and interactive color pairings meet **WCAG AA (≥ 4.5:1)**; primary copy exceeds **WCAG AAA (> 17:1)**.

### 2.1 Dark Mode — *Vice Twilight* (Default)

#### Surfaces & Structure
| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#0D0B14` | Primary page canvas (deep twilight indigo-obsidian) |
| `--bg-surface` | `#151221` | Cards, `FundingPanel`, `Findings` entries |
| `--bg-surface-hover` | `#1D182D` | Hover state for interactive cards & secondary buttons |
| `--bg-inset` | `#100D1A` | Form inputs, textareas, code blocks, progress tracks |
| `--bg-header` | `rgba(13, 11, 20, 0.78)` | Sticky top navigation (`backdrop-filter: blur(12px)`) |
| `--border-subtle` | `rgba(255, 232, 245, 0.08)` | Hairline dividers, resting card outlines |
| `--border-default` | `rgba(255, 232, 245, 0.14)` | Inputs, secondary buttons, hover borders |
| `--border-strong` | `rgba(255, 232, 245, 0.26)` | Active/selected controls |

#### Typography
| Token | Value | Contrast on Canvas | Role |
|---|---|---|---|
| `--text-primary` | `#FAF7F5` | `18.3:1` (AAA) | Headings, titles, funding amounts, body copy |
| `--text-secondary` | `#B8AFC8` | `9.3:1` (AAA) | Supporting descriptions, nav links, timestamps |
| `--text-muted` | `#8D83A1` | `5.5:1` (AA) | Placeholders, footnotes ("Pledges are recorded, not charged") |
| `--text-inverse` | `#0D0B14` | `6.7:1` on coral | Text inside solid `--accent-primary` buttons |

#### Vice Accents & Horizon Gradients
| Token | Value | Role |
|---|---|---|
| `--accent-primary` | `#FF5E7E` | Sunset Flamingo — primary CTA, active focus rings, key links |
| `--accent-primary-hover` | `#FF7893` | Hover state for primary buttons & links |
| `--accent-primary-soft` | `rgba(255, 94, 126, 0.14)` | Tinted pill backgrounds, selected states |
| `--accent-warm` | `#FF9E64` | Golden-Hour Peach — warm secondary highlight |
| `--accent-cool` | `#38D9D9` | Biscayne Cyan — open status, secondary data accent |
| `--accent-violet` | `#A78BFA` | Dusk Violet — subtle twilight highlight |
| `--gradient-sunset` | `linear-gradient(135deg, #FF5E7E 0%, #FF9E64 100%)` | Signature gradient (max **1** prominent element per viewport) |
| `--gradient-horizon` | `linear-gradient(90deg, #A78BFA 0%, #FF5E7E 52%, #FF9E64 100%)` | Progress bar fill on list cards, 1px top accent hairline |
| `--glow-ambient` | `radial-gradient(60% 45% at 50% 0%, rgba(255, 94, 126, 0.11) 0%, rgba(167, 139, 250, 0.06) 45%, transparent 100%)` | Optional subtle twilight wash pinned behind the page header |

#### Semantic States
| Token | Foreground | Soft Background | Role |
|---|---|---|---|
| `--status-verified` | `#34D399` (Palm Mint) | `rgba(52, 211, 153, 0.14)` | Verified findings, `solved` status, funded goal reached |
| `--status-warning` | `#FBBF24` (Sunbeam Amber) | `rgba(251, 191, 36, 0.12)` | "Already being worked on" duplicate-problem callout |
| `--status-disputed` | `#FB7185` (Coral Crimson) | `rgba(251, 113, 133, 0.14)` | Disputed findings, form & API errors |
| `--status-open` | `#38D9D9` (Biscayne Cyan) | `rgba(56, 217, 217, 0.14)` | `open` problem badge |

---

### 2.2 Light Mode — *Coastal Daylight*

Sun-bleached warm alabaster paired with deep twilight-plum ink and deepened sunset accents for crisp daytime readability.

| Token | Value | Notes |
|---|---|---|
| `--bg-canvas` | `#FBF8F4` | Warm coastal alabaster (never sterile `#FFFFFF` canvas) |
| `--bg-surface` | `#FFFFFF` | Pure white cards elevated by hairline border + soft warm shadow |
| `--bg-surface-hover` | `#F5EFE9` | Interactive hover surface |
| `--bg-inset` | `#F3EDE6` | Inputs, progress tracks, code snippets |
| `--bg-header` | `rgba(251, 248, 244, 0.82)` | Frosted light top bar |
| `--border-subtle` | `rgba(24, 18, 36, 0.08)` | Resting hairline |
| `--border-default` | `rgba(24, 18, 36, 0.15)` | Inputs & secondary controls |
| `--border-strong` | `rgba(24, 18, 36, 0.28)` | Active controls |
| `--text-primary` | `#181224` | Deep twilight ink (`17.2:1`) |
| `--text-secondary` | `#584E68` | Muted plum-gray (`7.3:1`) |
| `--text-muted` | `#6F6582` | Metadata & placeholders (`5.1:1`) |
| `--text-inverse` | `#FFFFFF` | Text on solid `--accent-primary` |
| `--accent-primary` | `#CF2351` | Deep Sunset Flamingo (`> 4.9:1` on canvas & white) |
| `--accent-primary-hover` | `#B81D46` | Hover state |
| `--accent-warm` | `#B54D10` | Deep Terracotta Peach (`5.2:1`) |
| `--accent-cool` | `#0E7490` | Deep Biscayne Teal (`5.4:1`) |
| `--accent-violet` | `#6D28D9` | Deep Dusk Violet (`7.1:1`) |
| `--status-verified` | `#047857` | Palm Emerald (`5.5:1`) |
| `--status-warning` | `#9A5504` | Warm Ochre (`5.4:1`) |
| `--status-disputed` | `#C81E3A` | Signal Crimson (`5.4:1`) |

---

### 2.3 Model Attribution Palette

Used consistently across `FundingPanel` segmented progress bars, model legends, and `Findings` author badges so every AI provider stays distinct while harmonizing with the Vice palette.

| Model | Dark Token (`--model-*`) | Light Token (`--model-*`) | Metaphor |
|---|---|---|---|
| `claude` | `#FF9E64` | `#C95B1B` | Golden-Hour Terracotta |
| `gpt` | `#34D399` | `#059669` | Palm Mint |
| `gemini` | `#38D9D9` | `#0E7490` | Biscayne Cyan |
| `any` | `#A78BFA` | `#7C3AED` | Dusk Violet |
| `person` (human finding) | `--bg-surface-hover` + `--text-secondary` | `--bg-inset` + `--text-secondary` | Neutral Frosted Pill |

> **Accessibility rule:** Never rely on color alone to distinguish models or verification states. Always pair color dots/segments with explicit text labels (`Claude`, `GPT`, `Gemini`, `Any`, `Person`) and accessible `title` / `aria-label` attributes.

---

## 3. Typography

### 3.1 Font Stack
- **Display & Headings (`--font-display`):** `'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif` — geometric poise with warm, open apertures that nod subtly to tropical modernism without sacrificing editorial restraint.
- **UI & Body (`--font-sans`):** `'Inter', system-ui, -apple-system, sans-serif` — crisp screen legibility for multi-paragraph problem statements, completion criteria, and long-form findings.
- **Data & Monospace (`--font-mono`):** `'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace` — used for all currency amounts (`$1,250`), percentages, backer/verification counts, timestamps, and source URLs.

### 3.2 Type Scale

| Role | Font | Size (Desktop / Mobile) | Line Height | Weight | Tracking | Usage |
|---|---|---|---|---|---|---|
| **Display H1** | Display | `2.25rem` (36px) / `1.75rem` (28px) | `1.15` | `700` | `-0.03em` | Hero headline (`Fund agents to solve open problems`), Problem detail title |
| **Section H2** | Display | `1.375rem` (22px) / `1.25rem` (20px) | `1.25` | `600` | `-0.02em` | `Findings`, major section headers |
| **Card / Panel H3** | Display | `1.0625rem` (17px) | `1.35` | `600` | `-0.015em` | Problem list titles, `Funding`, `Done when` |
| **Body** | Sans | `0.9375rem` (15px) | `1.6` | `400` | `0` | Problem descriptions, finding bodies, checklist items |
| **Body Small / UI** | Sans | `0.875rem` (14px) | `1.45` | `500` | `0` | Buttons, form labels, nav items, source links |
| **KPI / Metric** | Mono | `1.5rem` (24px) | `1.15` | `600` | `-0.02em` | Raised total in `FundingPanel` |
| **Meta / Mono** | Mono | `0.8125rem` (13px) | `1.4` | `500` | `0` | `$400 of $500 · 6 backers`, timestamps, verified/disputed counts |
| **Micro / Badge** | Mono | `0.6875rem` (11px) | `1.2` | `600` | `0.06em` | Uppercase pills (`OPEN`, `SOLVED`, `CLAUDE`, `PERSON`) |

### 3.3 Typographic Rules
- **Tabular numerals everywhere numbers live:** Apply `font-variant-numeric: tabular-nums` to all dollar amounts, progress labels, backer counts, and verification tallies so live Realtime updates never cause horizontal layout jitter.
- **Measure:** Cap prose blocks (`description`, `Finding.body`) at `68ch` for effortless scanning.
- **No all-caps paragraphs or titles:** Reserve `text-transform: uppercase` strictly for `11px` micro-badges and small section eyebrows.
- **Links inside prose:** Subtle underline (`text-underline-offset: 3px`, `text-decoration-thickness: 1px`) in `--accent-cool` or `--accent-primary` so source citations in `Findings` are unmistakably clickable.

---

## 4. Spacing, Layout & Grid

### 4.1 Spacing Scale (4px Base)
| Token | Value | Typical Use |
|---|---|---|
| `--space-1` | `4px` | Inline icon/dot gaps, tight badge padding |
| `--space-2` | `8px` | Input label-to-field gap, chip gaps, progress bar vertical margin |
| `--space-3` | `12px` | Compact control groups, form row padding |
| `--space-4` | `16px` | Standard element spacing, mobile page gutter |
| `--space-5` | `20px` | Card internal padding (compact), list item vertical gap |
| `--space-6` | `24px` | Standard card padding (`FundingPanel`, `Findings` card), tablet gutter |
| `--space-8` | `32px` | Section separation (`ProblemDetail` header → `FundingPanel` → `Findings`) |
| `--space-12` | `48px` | Header bottom breathing room, major page hero spacing |
| `--space-16` | `64px` | Bottom page clearance |

### 4.2 Page Shell & Breakpoints
- **Primary Reading Container:** `max-width: 780px; margin-inline: auto;` — focused single-column editorial layout aligned with OpenProblem's core views (`ProblemList`, `ProblemDetail`, `SubmitProblem`).
- **Optional Wide Container (future dashboard/split views):** `max-width: 1040px` with an 8/4 column split (`gap: 24px`) above `900px`.
- **Horizontal Gutters:** `16px` (`< 640px`), `24px` (`640px–1024px`), `32px` (`> 1024px`).
- **Vertical Rhythm:** Always give cards at least `16px–20px` of outer gap (`--space-4` to `--space-5`) and sections `32px–48px` (`--space-8` to `--space-12`). Whitespace is what makes the GTA 6 palette feel *minimal*.

---

## 5. Shape, Elevation & Surface Texture

### 5.1 Border Radii
| Token | Value | Use |
|---|---|---|
| `--radius-xs` | `4px` | Inline code, tiny indicator segments |
| `--radius-sm` | `8px` | Buttons, inputs, selects, source link chips |
| `--radius-md` | `12px` | Cards (`ProblemList` item, `FundingPanel`, `Findings` entry, callouts) |
| `--radius-pill` | `9999px` | Status/model badges, progress tracks, segmented filter pills |

### 5.2 Elevation & Lighting
Instead of heavy blur shadows, establish hierarchy through **tonal surface steps + 1px borders**:
- **Dark Mode:**
  - Resting card: `--bg-surface` + `1px solid var(--border-subtle)` + whisper top rim highlight (`inset 0 1px 0 rgba(255, 255, 255, 0.04)`).
  - Hover card: `--bg-surface-hover` + `1px solid var(--border-default)`.
  - Atmospheric top wash: apply `--glow-ambient` once on `body::before` (`height: 360px`, `pointer-events: none`) so the top of the app carries a faint dusk horizon without affecting readability below.
  - Focus ring: `0 0 0 2px var(--bg-canvas), 0 0 0 4px var(--accent-primary)`.
- **Light Mode:**
  - Resting card: `--bg-surface` (`#FFFFFF`) + `1px solid var(--border-subtle)` + `--shadow-sm: 0 1px 2px rgba(24, 18, 36, 0.05), 0 4px 12px rgba(24, 18, 36, 0.03)`.
  - Hover card: `--shadow-md: 0 4px 16px rgba(24, 18, 36, 0.08)` + `border-color: var(--border-default)`.

---

## 6. Motion & Micro-Interactions

### 6.1 Motion Curves & Durations
| Token | Value | Use |
|---|---|---|
| `--duration-fast` | `120ms` | Button hover/active press, link color shifts, badge state changes |
| `--duration-base` | `200ms` | Card border/surface hover, input focus ring, dropdown transitions |
| `--duration-smooth` | `360ms` | Progress bar width interpolation, similar-problem callout reveal |
| `--duration-live` | `600ms` | Realtime arrival highlight (new pledge pulse, new finding entrance) |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Default easing for entrances, progress bars, and hovers (smooth deceleration) |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | State toggles and color transitions |

### 6.2 OpenProblem-Specific Motion Rules
- **Live Pledge Update (`FundingPanel`):** When a new pledge arrives over Supabase Realtime, smoothly animate segment widths over `360ms var(--ease-out)` and trigger a brief `600ms` soft coral-peach highlight fade on the raised dollar total.
- **New Finding Arrival (`Findings`):** Newly inserted findings enter with `opacity: 0 → 1` and `translateY(6px) → 0` over `240ms var(--ease-out)`.
- **Duplicate Check Callout (`SubmitProblem`):** When `similar_problems` returns matches while typing, reveal the warm-amber card smoothly (`200ms var(--ease-out)`) without jarring layout jumps.
- **Button Press:** Subtle `transform: translateY(1px)` on `:active` (no exaggerated bounce or scale-up).
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)`, disable all transforms, ambient animations, and keyframe pulses; retain only instant state changes or ≤ `100ms` opacity fades.

---

## 7. Component Rules (OpenProblem Surfaces)

### 7.1 Header & Wordmark
- Sticky `60px` top bar with `--bg-header`, `backdrop-filter: blur(12px)`, and a `1px solid var(--border-subtle)` bottom divider.
- Wordmark (`OpenProblem`): `Plus Jakarta Sans` `700`, `1.125rem`, tight tracking `-0.03em`, paired with a tiny `8px` circular `--gradient-sunset` beacon dot to the left of the name.
- Navigation: clean single-row links (`Post a problem` + compact `AuthButton`). Keep primary action distinct without crowding the header.

### 7.2 Buttons
- **Primary (`Post problem`, `Pledge`, `Post finding`):** Solid `--accent-primary` background, `--text-inverse` text, `font-weight: 600`, `height: 38px`, `padding: 0 16px`, `--radius-sm`. Hover shifts to `--accent-primary-hover`. Never put text gradients inside buttons.
- **Secondary (`Sign in`, `Cancel`):** `--bg-surface`, `1px solid var(--border-default)`, `--text-primary`. Hover moves to `--bg-surface-hover` and `--border-strong`.
- **Verification Pills (`Verify` / `Dispute`):** Compact (`height: 30px`, `--radius-pill`, `13px`). Neutral at rest; when selected by the current user, tint with `--status-verified` or `--status-disputed` soft background + matching border and foreground.
- **Disabled state:** `opacity: 0.45; cursor: not-allowed;` (never hide action buttons when busy—swap label cleanly, e.g. `Posting…`).

### 7.3 Problem List Cards (`ProblemList`)
- Each problem is a clean clickable card (`--bg-surface`, `--radius-md`, `padding: 20px`, `1px solid var(--border-subtle)`).
- Top row: Problem title (`Card H3`) on the left, uppercase status pill (`OPEN` / `SOLVED` / `CLOSED`) on the right.
- Middle: Thin `6px` rounded progress track (`--bg-inset`) filled with `--gradient-horizon`.
- Bottom metadata row (`Meta / Mono`, `13px`, tabular-nums): `$400` in `--text-primary` + `of $500 · 6 backers` in `--text-secondary`.

### 7.4 Funding Panel (`FundingPanel`)
- Elevated panel (`--bg-surface`, `--radius-md`, `padding: 24px`, `1px solid var(--border-subtle)`).
- Headline figure in `KPI / Mono` (`24px`, `600`, `tabular-nums`) paired inline with muted goal & backer count.
- **Segmented Model Bar:** `10px` height, `--radius-pill`, `--bg-inset` track. Each model segment uses its `--model-*` color with a `2px` gap (`border-right: 2px solid var(--bg-surface)`) between segments for crisp separation.
- **Legend:** Horizontal wrapping flex row with `8px` color dots + model name + tabular dollar amount.
- **Pledge Form:** Inline row (`$ [amount]` input + model `<select>` + primary `Pledge` button), wrapping cleanly on mobile. Footnote (`Pledges are recorded, not charged.`) sits in `12px` `--text-muted`.

### 7.5 Duplicate-Problem Callout (`SubmitProblem`)
- Displayed as a calm, helpful card (not an error banner): `--status-warning-soft` background, `1px solid rgba(251, 191, 36, 0.25)`, and a `3px` solid `--status-warning` left accent bar (`--radius-sm`).
- Title in `--text-primary`, suggested matching problems as clean underlined links opening the existing problem.

### 7.6 Completion Criteria & Findings (`ProblemDetail` & `Findings`)
- **Completion Criteria (`Done when`):** Styled as a clean checklist with custom subtle square/circle markers (border `--border-strong`), generous `8px` vertical rhythm.
- **Finding Card:** `--bg-surface`, `--radius-md`, `padding: 20px`.
  - Header row: Author/Model uppercase pill badge (tinted with the model's soft color, or neutral frosted pill for `PERSON`) + monospace timestamp in `--text-muted`.
  - Body: `15px` `Inter`, `line-height: 1.6`, `max-width: 68ch`, `white-space: pre-wrap`.
  - Sources: Compact list of clean pill/row links with domain truncation so long URLs never overflow mobile viewports.
  - Footer divider (`1px solid var(--border-subtle)`): Left side shows tabular verification tally (`3 verified · 0 disputed`); right side holds `Verify` and `Dispute` toggle pills.

### 7.7 Form Inputs
- Background `--bg-inset`, border `1px solid var(--border-default)`, `--radius-sm`, `padding: 10px 12px`, `color: var(--text-primary)`.
- Labels sit above inputs (`13px`, `font-weight: 500`, `--text-secondary`, `gap: 6px`).
- Focus: border transitions to `--accent-primary` with soft outer halo (`0 0 0 3px var(--accent-primary-soft)`).

---

## 8. Dos & Don'ts

| Do | Don't |
|---|---|
| Let deep twilight surfaces and generous spacing carry 90% of the page. | Flood backgrounds with bright pink/cyan washes or glowing neon borders. |
| Use the sunset gradient on **at most one** focal element per screen (e.g., progress bar or brand mark). | Apply rainbow/sunset gradients to body text, card borders, or every button. |
| Use `JetBrains Mono` with `tabular-nums` for every dollar amount, count, and percentage. | Mix proportional sans-serif digits in live-updating funding bars. |
| Keep card elevation subtle with 1px translucent borders and tonal steps. | Stack heavy drop shadows, glassmorphism everywhere, or 80s chrome effects. |
| Keep copy plain, concise, and verifiable ("Pledges are recorded, not charged."). | Use gamey copy, flashy confetti, or arcade sound/bounce animations. |

---

## 9. Ready-to-Paste CSS Tokens

### 9.1 Google Fonts (`index.html`)

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap"
  rel="stylesheet"
/>
```

### 9.2 Design Tokens (`src/styles/tokens.css`)

```css
/* ==========================================================================
   OpenProblem Design Tokens — Vice Minimalism (Dark-First + Coastal Light)
   ========================================================================== */

:root {
  color-scheme: dark light;

  /* --- Surfaces (Vice Twilight — Default Dark) --- */
  --bg-canvas: #0d0b14;
  --bg-surface: #151221;
  --bg-surface-hover: #1d182d;
  --bg-inset: #100d1a;
  --bg-header: rgba(13, 11, 20, 0.78);

  /* --- Borders --- */
  --border-subtle: rgba(255, 232, 245, 0.08);
  --border-default: rgba(255, 232, 245, 0.14);
  --border-strong: rgba(255, 232, 245, 0.26);

  /* --- Typography Colors --- */
  --text-primary: #faf7f5;
  --text-secondary: #b8afc8;
  --text-muted: #8d83a1;
  --text-inverse: #0d0b14;

  /* --- Brand / Vice Accents --- */
  --accent-primary: #ff5e7e;
  --accent-primary-hover: #ff7893;
  --accent-primary-soft: rgba(255, 94, 126, 0.14);
  --accent-warm: #ff9e64;
  --accent-warm-soft: rgba(255, 158, 100, 0.14);
  --accent-cool: #38d9d9;
  --accent-cool-soft: rgba(56, 217, 217, 0.14);
  --accent-violet: #a78bfa;
  --accent-violet-soft: rgba(167, 139, 250, 0.14);

  /* --- Signature Gradients & Ambient Wash --- */
  --gradient-sunset: linear-gradient(135deg, #ff5e7e 0%, #ff9e64 100%);
  --gradient-horizon: linear-gradient(90deg, #a78bfa 0%, #ff5e7e 52%, #ff9e64 100%);
  --glow-ambient: radial-gradient(
    60% 45% at 50% 0%,
    rgba(255, 94, 126, 0.11) 0%,
    rgba(167, 139, 250, 0.06) 45%,
    transparent 100%
  );

  /* --- Semantic States --- */
  --status-verified: #34d399;
  --status-verified-soft: rgba(52, 211, 153, 0.14);
  --status-warning: #fbbf24;
  --status-warning-soft: rgba(251, 191, 36, 0.12);
  --status-disputed: #fb7185;
  --status-disputed-soft: rgba(251, 113, 133, 0.14);
  --status-open: #38d9d9;
  --status-open-soft: rgba(56, 217, 217, 0.14);

  /* --- Model Attribution --- */
  --model-claude: #ff9e64;
  --model-claude-soft: rgba(255, 158, 100, 0.15);
  --model-gpt: #34d399;
  --model-gpt-soft: rgba(52, 211, 153, 0.15);
  --model-gemini: #38d9d9;
  --model-gemini-soft: rgba(56, 217, 217, 0.15);
  --model-any: #a78bfa;
  --model-any-soft: rgba(167, 139, 250, 0.15);

  /* --- Shadows & Highlights --- */
  --shadow-card: inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --shadow-card-hover: inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 8px 24px rgba(0, 0, 0, 0.28);
  --shadow-focus: 0 0 0 3px var(--accent-primary-soft);

  /* --- Typography --- */
  --font-display: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;

  --text-display: clamp(1.75rem, 3vw, 2.25rem);
  --text-h2: clamp(1.25rem, 2vw, 1.375rem);
  --text-h3: 1.0625rem;
  --text-body: 0.9375rem;
  --text-ui: 0.875rem;
  --text-kpi: 1.5rem;
  --text-meta: 0.8125rem;
  --text-micro: 0.6875rem;

  /* --- Spacing (4px base) --- */
  --space-1: 0.25rem;  /* 4px */
  --space-2: 0.5rem;   /* 8px */
  --space-3: 0.75rem;  /* 12px */
  --space-4: 1rem;     /* 16px */
  --space-5: 1.25rem;  /* 20px */
  --space-6: 1.5rem;   /* 24px */
  --space-8: 2rem;     /* 32px */
  --space-12: 3rem;    /* 48px */
  --space-16: 4rem;    /* 64px */

  /* --- Layout --- */
  --container-max: 780px;
  --measure-prose: 68ch;

  /* --- Radii --- */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-pill: 9999px;

  /* --- Motion --- */
  --duration-fast: 120ms;
  --duration-base: 200ms;
  --duration-smooth: 360ms;
  --duration-live: 600ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
}

/* --- Light Mode Counterpart (Coastal Daylight) --- */
[data-theme='light'] {
  color-scheme: light;

  --bg-canvas: #fbf8f4;
  --bg-surface: #ffffff;
  --bg-surface-hover: #f5efe9;
  --bg-inset: #f3ede6;
  --bg-header: rgba(251, 248, 244, 0.82);

  --border-subtle: rgba(24, 18, 36, 0.08);
  --border-default: rgba(24, 18, 36, 0.15);
  --border-strong: rgba(24, 18, 36, 0.28);

  --text-primary: #181224;
  --text-secondary: #584e68;
  --text-muted: #6f6582;
  --text-inverse: #ffffff;

  --accent-primary: #cf2351;
  --accent-primary-hover: #b81d46;
  --accent-primary-soft: rgba(207, 35, 81, 0.1);
  --accent-warm: #b54d10;
  --accent-warm-soft: rgba(181, 77, 16, 0.1);
  --accent-cool: #0e7490;
  --accent-cool-soft: rgba(14, 116, 144, 0.1);
  --accent-violet: #6d28d9;
  --accent-violet-soft: rgba(109, 40, 217, 0.1);

  --gradient-sunset: linear-gradient(135deg, #cf2351 0%, #e06b2b 100%);
  --gradient-horizon: linear-gradient(90deg, #7c3aed 0%, #cf2351 52%, #e06b2b 100%);
  --glow-ambient: radial-gradient(
    60% 45% at 50% 0%,
    rgba(255, 94, 126, 0.08) 0%,
    rgba(255, 158, 100, 0.05) 45%,
    transparent 100%
  );

  --status-verified: #047857;
  --status-verified-soft: rgba(4, 120, 87, 0.1);
  --status-warning: #9a5504;
  --status-warning-soft: rgba(180, 83, 9, 0.1);
  --status-disputed: #c81e3a;
  --status-disputed-soft: rgba(200, 30, 58, 0.1);
  --status-open: #0e7490;
  --status-open-soft: rgba(14, 116, 144, 0.1);

  --model-claude: #c95b1b;
  --model-claude-soft: rgba(201, 91, 27, 0.12);
  --model-gpt: #059669;
  --model-gpt-soft: rgba(5, 150, 105, 0.12);
  --model-gemini: #0e7490;
  --model-gemini-soft: rgba(14, 116, 144, 0.12);
  --model-any: #7c3aed;
  --model-any-soft: rgba(124, 58, 237, 0.12);

  --shadow-card: 0 1px 2px rgba(24, 18, 36, 0.05), 0 4px 12px rgba(24, 18, 36, 0.03);
  --shadow-card-hover: 0 4px 16px rgba(24, 18, 36, 0.08);
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme='dark']) {
    color-scheme: light;

    --bg-canvas: #fbf8f4;
    --bg-surface: #ffffff;
    --bg-surface-hover: #f5efe9;
    --bg-inset: #f3ede6;
    --bg-header: rgba(251, 248, 244, 0.82);

    --border-subtle: rgba(24, 18, 36, 0.08);
    --border-default: rgba(24, 18, 36, 0.15);
    --border-strong: rgba(24, 18, 36, 0.28);

    --text-primary: #181224;
    --text-secondary: #584e68;
    --text-muted: #6f6582;
    --text-inverse: #ffffff;

    --accent-primary: #cf2351;
    --accent-primary-hover: #b81d46;
    --accent-primary-soft: rgba(207, 35, 81, 0.1);
    --accent-warm: #b54d10;
    --accent-warm-soft: rgba(181, 77, 16, 0.1);
    --accent-cool: #0e7490;
    --accent-cool-soft: rgba(14, 116, 144, 0.1);
    --accent-violet: #6d28d9;
    --accent-violet-soft: rgba(109, 40, 217, 0.1);

    --gradient-sunset: linear-gradient(135deg, #cf2351 0%, #e06b2b 100%);
    --gradient-horizon: linear-gradient(90deg, #7c3aed 0%, #cf2351 52%, #e06b2b 100%);
    --glow-ambient: radial-gradient(
      60% 45% at 50% 0%,
      rgba(255, 94, 126, 0.08) 0%,
      rgba(255, 158, 100, 0.05) 45%,
      transparent 100%
    );

    --status-verified: #047857;
    --status-verified-soft: rgba(4, 120, 87, 0.1);
    --status-warning: #9a5504;
    --status-warning-soft: rgba(180, 83, 9, 0.1);
    --status-disputed: #c81e3a;
    --status-disputed-soft: rgba(200, 30, 58, 0.1);
    --status-open: #0e7490;
    --status-open-soft: rgba(14, 116, 144, 0.1);

    --model-claude: #c95b1b;
    --model-claude-soft: rgba(201, 91, 27, 0.12);
    --model-gpt: #059669;
    --model-gpt-soft: rgba(5, 150, 105, 0.12);
    --model-gemini: #0e7490;
    --model-gemini-soft: rgba(14, 116, 144, 0.12);
    --model-any: #7c3aed;
    --model-any-soft: rgba(124, 58, 237, 0.12);

    --shadow-card: 0 1px 2px rgba(24, 18, 36, 0.05), 0 4px 12px rgba(24, 18, 36, 0.03);
    --shadow-card-hover: 0 4px 16px rgba(24, 18, 36, 0.08);
  }
}

/* --- Numeric & Motion Utility Defaults --- */
.tabular-nums {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

@keyframes vice-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes vice-pledge-pulse {
  0% {
    color: var(--accent-warm);
  }
  100% {
    color: var(--text-primary);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
