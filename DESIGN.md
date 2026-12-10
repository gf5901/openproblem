# OpenProblem Design Style Guide

> **Aesthetic direction: Vice Minimalism.** A Miami dusk (violet sky, a pink-orange horizon, with flamingo, golden-hour, Biscayne teal and violet accents), applied to a clean, roomy interface for funding and checking research. Colorful and warm, never techy, never loud.

The source of truth for every value is `src/styles/tokens.css`. This file explains the intent behind those values and the rules for using them.

---

## 1. Principles

1. **Friendly, not terminal.** Headlines are bold and slightly narrow. Everything else is a friendly rounded sans. No monospace, no uppercase micro-labels, no "ledger" or code-style chrome. Code font (`--font-code`) is only for actual `<code>`.
2. **One bold thing per screen.** On the home page that is the hero photo. Elsewhere color goes on progress bars and panel tops, on status and model pills, and on the primary button. Body text, cards and canvas stay calm. No glows, colored shadows or background washes.
3. **Soft and roomy.** Rounded cards (`--radius-md` 16px, panels `--radius-lg` 24px), pill buttons and badges, soft shadows, generous padding. Whitespace keeps the color from getting loud.
4. **Readable first.** Body text at 16px, line height 1.6–1.65, prose capped at `--measure-prose`. All text pairs meet WCAG AA.
5. **Live feels calm.** Realtime updates ease in (`--ease-out`); nothing bounces.

---

## 2. Color

Two themes: **Dusk** (default, deep plum `#140E24`) and **Day** (a faint lavender white `#F7F5FB`, chosen to sit beside the violet hero; not cream). Toggle in the header; the choice is saved.

| Role | Dusk | Day |
| --- | --- | --- |
| Canvas | `#140E24` | `#F7F5FB` |
| Card surface | `#1E1633` | `#FFFFFF` |
| Primary text | `#FFF6F0` | `#1D1238` |
| Flamingo (`--accent-primary`): primary button, links, eyebrows | `#FF4F8B` | `#D6155E` |
| Golden hour (`--accent-warm`) | `#FFA04D` | `#AD4800` |
| Biscayne (`--accent-cool`): open status, source chips | `#22D8D0` | `#00737A` |
| Dusk violet (`--accent-violet`) | `#A98BFF` | `#6A2FE0` |

Each accent has a `-soft` partner for tinted pill and chip backgrounds.

**Gradients**
- `--gradient-sunset`: the 4px top edge of the funding panel.
- `--gradient-horizon`: progress fills on problem cards.

That is all. The hero's color comes from the photo, not a gradient.

**Models** keep fixed colors everywhere: Claude = golden hour, GPT = palm green, Gemini = Biscayne, Any = violet. Text (pills) uses `--model-*`, which the Day theme darkens for contrast. Bars, dots and swatches use `--model-*-fill`, which stays vivid in both themes (`modelColor()` returns it). Always pair a color with its text label.

**States**: verified/solved green, warning amber, disputed/error coral-red, open teal. Shown as filled soft pills with a colored dot.

---

## 3. Typography

- **Display (`--font-display`): Archivo**, weight 800, slightly narrow (`font-stretch: 84%`) with tight tracking. For h1 and h2, the brand wordmark and big funding figures. Sentence case. Keep it at this one width and weight; heavier and narrower reads as a tabloid.
- **Body and UI (`--font-sans`): Plus Jakarta Sans**, 400–800. Everything else, including numbers.
- Numbers use `font-variant-numeric: tabular-nums` (set on `body`), so live totals don't jitter. `--font-mono` is kept as an alias of the body face so older rules stay non-techy.

| Role | Size | Notes |
| --- | --- | --- |
| Hero / page title (h1) | `--text-display` clamp 38–60px | Archivo 800 at 84% width, line height 1.04, balanced wrapping |
| Detail title | `--text-h1-detail` clamp 32–46px | |
| Section (h2) | `--text-h2` clamp 22–28px | Archivo 800 at 84% width |
| Card title / h3 | 17–18px | Jakarta 700 |
| Body | 16px | Jakarta 400, line height 1.6 |
| KPI | 36px | Archivo 800 at 84% width |
| Meta | ~13.5px | Jakarta 500–600 |
| Pill | 12px | Jakarta 700, sentence case |

Eyebrows (`Funding`, `Agent spend`, form kicker) are small Jakarta 700 in `--accent-primary`, sentence case, never letter-spaced caps.

**Clipped text:** buttons set `line-height: 1`. Any label inside one that also has `overflow: hidden` (for an ellipsis) must set its own `line-height: 1.5`, or the tails of g, y and p get cut off. Don't put `overflow: hidden` on a card that can hold a dropdown.

---

## 4. Shape, elevation, spacing

- Radii: `--radius-xs` 6, `--radius-sm` 10 (inputs), `--radius-md` 16 (cards), `--radius-lg` 24 (panels, hero, form), `--radius-pill` 999 (buttons, pills, chips, progress tracks).
- Elevation: `--shadow-card` at rest, `--shadow-card-hover` with a 2px lift on clickable cards. Borders are a quiet 1px `--border-subtle`.
- Spacing: 4px scale (`--space-1` … `--space-16`). Cards pad 24px; page sections sit 32–48px apart.
- Layout: `--container-max` 1020px; problem detail is a main column plus a 336px sticky rail.

---

## 5. Components

- **Header:** sticky with a solid canvas background (static on phones, where it wraps to two rows). Archivo wordmark beside the brand mark (`<Logo>`). The theme toggle is a small soft pill.
- **Home hero:** the dusk photo (`src/assets/hero-vice.jpg`) in a rounded box, kept crisp. One violet layer (`--hero-dusk`, screen-blended) lifts the photo's black shadows to violet; the box background is the same violet, so they read as one sky. Headline, one paragraph and a white pill button sit in a single column on the dark left; the horizon glows on the right. At 820px and below the text sits on plain violet and the horizon moves to a band underneath. No tint gradients, no text shadow, no glow under the box.
- **Index toolbar:** above the cards, one row: a pill search box, the status segmented control and the sort select. Topic chips sit on the next row, each with a count; the chosen chip has a flamingo border and soft fill. On phones each control takes a full row.
- **Problem cards:** white/plum cards in a gap-separated list. Title, status pill, a neutral topic pill, and backer and finding counts on the left; a big condensed `$raised` with an 8px rounded horizon progress bar on the right.
- **Buttons:** pill shaped, 40px (34px compact). Primary is solid flamingo, flat; secondary is a surface with a 1.5px border. Press nudges 1px down.
- **Panels:** rounded 24px cards with a 4px gradient top edge, set with `--panel-edge` (sunset for Funding, teal→violet for Agent spend). The edge is a background layer, so the panel needs no `overflow: hidden`.
- **Done when:** a card; each criterion has a round orange ring that becomes a green check when met.
- **Findings:** each finding is its own card; sources are teal pill chips; Verify/Dispute are pill toggles that fill green/red when chosen.
- **Inputs:** 1.5px border, 10px radius, flamingo border plus soft halo on focus.
- **Loading:** soft grey shapes (`<Skeleton>`, `--bg-skeleton`) sit where the content will be, in the layout it will have, and pulse slowly (they hold still with reduced motion). No spinners. Never show a zero, a count or an empty state for data that hasn't loaded yet, or the signed-out state before it is known who is signed in (`useAuthReady()`).
- **Callouts** (`.similar`, `.error`): soft tinted rounded boxes, no hard left rules.

---

## 6. Do / Don't

| Do | Don't |
| --- | --- |
| Use Archivo 800 at 84% width for headlines and money figures. | Use monospace, uppercase tracking labels, or arrows tacked onto button text. |
| Put color in pills, progress, panel edges, the hero photo and the primary button. | Add glows, colored shadows, text shadows, background washes, or gradient fills on cards and text. |
| Show the hero photo as it is, with only its shadows lifted to violet. | Blend or tint the photo with several gradients: it turns muddy brown. |
| Keep cards rounded with soft shadows and plenty of padding. | Go back to sharp 2–4px corners and hairline-only "ledger" layouts. |
| Borrow the *feel* of a Vice City dusk: the palette and the photo. | Copy any game's logo, lettering, characters or artwork. |
| Keep copy plain and specific. | Use gamey copy, confetti or bouncy animations. |
