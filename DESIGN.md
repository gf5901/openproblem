# OpenProblem Design Style Guide

> **Aesthetic direction: Vice Poster Minimalism.** The look of a Miami sunset poster (flamingo pink, golden-hour orange, Biscayne teal, dusk violet over a deep plum sky), applied to a clean, roomy interface for funding and checking research. Colorful and warm, never techy.

The source of truth for every value is `src/styles/tokens.css`. This file explains the intent behind those values and the rules for using them.

---

## 1. Principles

1. **Poster, not terminal.** Headlines are big, bold and condensed. Everything else is a friendly rounded sans. No monospace, no uppercase micro-labels, no "ledger" or code-style chrome. Code font (`--font-code`) is only for actual `<code>`.
2. **Colorful where it means something.** The sunset palette goes on the hero, on progress bars and panel tops, on status and model pills, and on the primary button. Body text, cards and canvas stay calm.
3. **Soft and roomy.** Rounded cards (`--radius-md` 16px, panels `--radius-lg` 24px), pill buttons and badges, soft shadows, generous padding. Whitespace keeps the color from getting loud.
4. **Readable first.** Body text at 16px, line height 1.6–1.65, prose capped at `--measure-prose`. All text pairs meet WCAG AA.
5. **Live feels calm.** Realtime updates ease in (`--ease-out`); nothing bounces.

---

## 2. Color

Two themes, both colorful: **Dusk** (default, deep plum `#140E24`) and **Day** (warm cream `#FFF7F0`). Toggle in the header; the choice is saved.

| Role | Dusk | Day |
| --- | --- | --- |
| Canvas | `#140E24` | `#FFF7F0` |
| Card surface | `#1E1633` | `#FFFFFF` |
| Primary text | `#FFF6F0` | `#22122E` |
| Flamingo (`--accent-primary`): primary button, links, eyebrows | `#FF4F8B` | `#D6155E` |
| Golden hour (`--accent-warm`) | `#FFA04D` | `#B84D00` |
| Biscayne (`--accent-cool`): open status, source chips | `#22D8D0` | `#007C82` |
| Dusk violet (`--accent-violet`) | `#A98BFF` | `#6A2FE0` |

Each accent has a `-soft` partner for tinted pill and chip backgrounds.

**Gradients**
- `--gradient-sky`: the hero poster (plum → magenta → coral → gold).
- `--gradient-sunset`: the 5px top edge of the funding panel.
- `--gradient-horizon`: progress fills on problem cards.
- `--glow-ambient`: a soft sunset wash fixed behind the top of every page.

**Models** keep fixed colors everywhere (pills, funding segments, legend dots): Claude = golden hour, GPT = palm green, Gemini = Biscayne, Any = violet. Always pair a color with its text label.

**States**: verified/solved green, warning amber, disputed/error coral-red, open teal. Shown as filled soft pills with a colored dot.

---

## 3. Typography

- **Display (`--font-display`): Archivo**, used condensed (`font-stretch: 72–80%`) at weight 800–850. For h1 and h2, the brand wordmark and big funding figures. Sentence case.
- **Body and UI (`--font-sans`): Plus Jakarta Sans**, 400–800. Everything else, including numbers.
- Numbers use `font-variant-numeric: tabular-nums` (set on `body`), so live totals don't jitter. `--font-mono` is kept as an alias of the body face so older rules stay non-techy.

| Role | Size | Notes |
| --- | --- | --- |
| Hero / page title (h1) | `--text-display` clamp 44–76px | Archivo 850, condensed, line height 0.98 |
| Detail title | `--text-h1-detail` clamp 32–46px | |
| Section (h2) | `--text-h2` clamp 22–28px | Archivo 800, condensed |
| Card title / h3 | 17–18px | Jakarta 700 |
| Body | 16px | Jakarta 400, line height 1.6 |
| KPI | 36px | Archivo 850, condensed |
| Meta | ~13.5px | Jakarta 500–600 |
| Pill | 12px | Jakarta 700, sentence case |

Eyebrows (`Funding`, `Agent spend`, form kicker) are small Jakarta 700 in `--accent-primary`, sentence case, never letter-spaced caps.

---

## 4. Shape, elevation, spacing

- Radii: `--radius-xs` 6, `--radius-sm` 10 (inputs), `--radius-md` 16 (cards), `--radius-lg` 24 (panels, hero, form), `--radius-pill` 999 (buttons, pills, chips, progress tracks).
- Elevation: `--shadow-card` at rest, `--shadow-card-hover` with a 2px lift on clickable cards. Borders are a quiet 1px `--border-subtle`.
- Spacing: 4px scale (`--space-1` … `--space-16`). Cards pad 24px; page sections sit 32–48px apart.
- Layout: `--container-max` 1020px; problem detail is a main column plus a 336px sticky rail.

---

## 5. Components

- **Header:** sticky, frosted (`backdrop-filter`), condensed Archivo wordmark beside the brand mark (`<Logo>`). The theme toggle is a small soft pill.
- **Home hero:** a full-width rounded poster: sky gradient + the horizon photo (luminosity-blended) + tint, white condensed headline, and a cream pill CTA.
- **Problem cards:** white/plum cards in a gap-separated list. Title, status pill and backer count on the left; a big condensed `$raised` with an 8px rounded horizon progress bar on the right.
- **Buttons:** pill shaped, 40px (34px compact). Primary is solid flamingo with a colored glow; secondary is a surface with a 1.5px border. Press nudges 1px down.
- **Panels:** rounded 24px cards with a 5px gradient top edge (sunset for Funding, teal→violet for Agent spend).
- **Done when:** a card; each criterion has a round orange ring that becomes a green check when met.
- **Findings:** each finding is its own card; sources are teal pill chips; Verify/Dispute are pill toggles that fill green/red when chosen.
- **Inputs:** 1.5px border, 10px radius, flamingo border plus soft halo on focus.
- **Callouts** (`.similar`, `.error`): soft tinted rounded boxes, no hard left rules.

---

## 6. Do / Don't

| Do | Don't |
| --- | --- |
| Use condensed Archivo for big headlines and money figures. | Use monospace, uppercase tracking labels, or terminal-style arrows for UI text. |
| Put color in pills, progress, panel edges, the hero and the primary button. | Fill card backgrounds or body text with gradients. |
| Keep cards rounded with soft shadows and plenty of padding. | Go back to sharp 2–4px corners and hairline-only "ledger" layouts. |
| Borrow the *feel* of a Vice City sunset: palette and poster typography. | Copy any game's logo, lettering, characters or artwork. |
| Keep copy plain and specific. | Use gamey copy, confetti or bouncy animations. |
