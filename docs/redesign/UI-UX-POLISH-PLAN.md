# Kyphira UI/UX polish plan

Audit of 2026-12-04, branch `claude/practical-feynman-v83ilb` at `6cdf837`. Planning only: no app code, styles or config were changed.

**How it was checked.** A production build (`npm run build` with placeholder Supabase keys) served by `scripts/serve-dist.mjs`, which mirrors Vercel's routing. I used this instead of `vite dev` because it is what users get. Signed-in screens ran on a fake session and fake API, with real catalogue rows from production search. Every route was captured at 375, 768 and 1280 px in Paper (light) and Soot (dark), with Arabic light at 375 px as an RTL check: **229 screens**. Each screen got axe (WCAG 2.2 AA), tap-target sizes, horizontal overflow, layout shift, headings and console errors. A second pass opened states (Search detail, More sheet and drop-down, account menu, upgrade sheet) and tabbed through the Bench at 375 and 1280.

- Screens: `docs/redesign/audit/screens/<screen>__<locale>-<theme>__<width>.jpg`; automatic checks in `screens/findings.json`.
- Open states: `docs/redesign/audit/states/` and `states/interactions.json`, `states/search-detail.json`.
- Scripts to re-run: `docs/redesign/audit/capture.mjs`, `docs/redesign/audit/interactions.mjs`.

**Sources of truth read:** `src/brand.js`, `src/lib/theme.js`, `tailwind.config.js`, `public/brand/`, `docs/Kyphira_Brief_v8.md`, `docs/redesign/PHASE-1.md`, `docs/redesign/KYPHIRA-HANDOFF.md`, plus `docs/redesign/motion/GRAMMAR.md` (the motion tokens). Two of them disagree with the brief you gave me; see section 7.

**Already sound (no work proposed):**
- No horizontal overflow on any of the 229 screens.
- One `h1` per page.
- Layout shift is 0 on `/` and `/library` at every width, with and without reduced motion. Re-measured without screenshots: the 1.37 and 1.74 values in `findings.json` come from Playwright resizing the page for full-page shots.
- All 90 keyboard stops on the Bench show a 2 px focus ring (`src/index.css:163`; `Stepper` uses `focus-within`).
- Every Bench number field has a label and `inputMode="decimal"`.
- Reduced motion is guarded by `src/motion/grammar.test.js`.

---

## 1. Executive summary

1. **Search detail is unreadable in Paper.** It uses colours left over from the old dark palette (`#CDBF9E`, `#DCCFB2`) on a light card: 1.46–1.73:1. The accord bars fail contrast in both themes. Search is the first tab in the phone bar.
2. **One control, five "selected" looks.** Choices show selection by an ink fill, a resin fill, a sand fill, a resin border or an underline. On Paper, a resin fill alone is 2.99:1 against the card, below the 3:1 that WCAG 1.4.11 asks of a state.
3. **The Bench hides its tool.** At 1280×800 the first input is about 990 px down, below the fold. Between 768 and 1023 px the results are 1,350 px below the inputs, with no pinned strip and no sticky readout.
4. **The system leaks.** 48 primary buttons are hand-built instead of `kx/Button`. The code uses 196 arbitrary font sizes, text at 10 px in 14 places, and Instrument Serif (one weight) as body text and in synthetic bold. Room headers are built three ways, and two rooms are both numbered "II".
5. **Bench-critical targets are under 44 px:** the info buttons (24 px, 18 on the Bench), the Pro badge (36 px, every page), the mode chips (34), the Family select (38) and the sign-in form (38–42).

**Direction:** no new look. First fix the contrast failures (Phase A, under a day). Then make the existing tokens the only way to draw: one selected state, one type scale, one button, one room header (Phase B). Then rework the three layouts that fight the bench workflow: the Bench above the fold on desktop and tablet, the Search detail, and the upgrade sheet on phones (Phase C).

---

## 2. Findings

Severity: **P0** blocks a primary task or fails AA on a primary path. **P1** is real friction, or an AA failure on a secondary path. **P2** is polish. Effort: **S** under 2 h, **M** under a day, **L** more than a day. Screens are relative to `docs/redesign/audit/`.

| ID | Room / screen | Issue | Evidence | Sev | Eff | Fix |
|---|---|---|---|---|---|---|
| F1 | Search detail | About text, meta line, season and olfactive-profile labels hard-coded in the old dark palette: 1.46–1.73:1 on the Paper card (axe: 14 nodes) | `src/components/PerfumeSearch.jsx:164,208,244,265,721,798`; `states/search-detail__en-light__375.jpg`; `states/search-detail.json` | P0 | S | Replace with `COLORS.inkSoft` / `dim` / `ink` |
| F2 | Search detail, note bubbles | Text colour on accord bars chosen by a luminance threshold, not by contrast: 2.65–4.47:1 in both themes (axe: 5 nodes in Soot) | `src/lib/fragranceStyle.js:40-46` (`inkOn`); `PerfumeSearch.jsx:185,206` | P0 | S | `inkOn()` returns whichever of the two inks has the higher contrast ratio; test it against every accord colour |
| F3 | Search detail | Accord palette (lime, signal red, teal, pink) clashes with stone and brass | `src/lib/fragranceStyle.js` (`accordColor`); `states/search-detail__en-light__375.jpg` | P1 | M | **Proposal:** remap to about 10 muted earth tones derived from the palette (section 3.6) |
| F4 | All rooms | "Selected" drawn five ways: ink fill (Simple/Blend, wide tab row), resin fill (bottle, strength, margin, onboarding), sand fill + ink border (Journal sort, date, Orders mix, Library filter), resin border only (Bench modes), underline (room tabs) | `screens/bench__en-light__375.jpg`, `journal__en-light__375.jpg`, `orders__en-light__375.jpg`, `onboarding__en-light__375.jpg` | P1 | M | One selected token set plus `kx/Segmented` (3.1, 3.4) |
| F5 | Bench, onboarding, Selector | Resin fill `#B8893A` as the only selected cue: 2.79:1 on paper, 2.99 on card, 2.53 on sand (under 3:1, WCAG 1.4.11). The Selector's check icon is the same colour | `src/lib/theme.js:28`; `src/components/selector/Choices.jsx:19` | P1 | S | 1 px `actionText` border on every selected fill (3.1) |
| F6 | Library guides | Drop cap in resin on Paper: 2.79:1 (large text needs 3:1) | `src/index.css:102-104` | P1 | S | `color: var(--c-action-text)` |
| F7 | Atlas fragrance (Soot) | Pyramid layer labels 3.92–4.27:1: `inkSoft` over a resin band at up to 0.3 opacity | `src/components/atlas/Pyramid.jsx:20-22`; `screens/atlas-frag__en-dark__375.jpg`; `findings.json` | P1 | S | Labels in `COLORS.ink`, or cap the band at 0.18 behind the label row |
| F8 | Bench (1280×800) | First input about 990 px down. Above it: header, tab row, rename notice, room beam, room header, resting card (160 px), orders card | `screens/bench__en-light__1280.jpg` (formula rail top at 751 px, `findings.json` "fixed") | P0 | M | Compact Bench header; resting and orders as one-line rows (the phone already does this) (4.1) |
| F9 | Bench (768–1023 px) | Neither the phone's pinned result strip nor the desktop's sticky readout: results start about 1,350 px below the inputs | `FragranceBlendCalculator.jsx:148` (strip is `md:hidden`), `:268` (sticky readout from 1024); `screens/bench__en-light__768.jpg`; `findings.json` (no fixed or sticky element at 768) | P1 | M | Keep the pinned strip up to `lg` (4.1) |
| F10 | Bench | Name (48 px) and Family select (38 px) side by side do not line up; the name placeholder is cut ("The name on your") at 375 | `screens/bench__en-light__375.jpg`; `findings.json` inputs | P1 | S | Select at 48 px; shorter placeholder or stack under 400 px |
| F11 | Bench | Disabled Log and Advise buttons are resin at 50 % opacity and read as broken; `kx/Button` greys out instead (sand / dim) | `src/components/FragranceBlendCalculator.jsx:1034,1148`; `src/components/kx/Button.jsx:16-18` | P2 | S | Use `kx/Button`'s disabled style (comes free with F12) |
| F12 | All rooms | 48 hand-built resin primaries (`background: COLORS.amber`) outside `kx/Button`; 217 raw `<button>`s in 60 files; three disabled styles | `grep "background: COLORS.amber"`; e.g. `FragranceBlendCalculator.jsx:1147`, `JournalRoom.jsx`, `Account.jsx`, `BenchMode.jsx` (4 each) | P1 | L | Migrate primaries to `kx/Button`, room by room (Phase B) |
| F13 | All | Primary hover is `opacity: .9`, which lowers text contrast. The `actionHover` token exists but nothing uses it | `src/components/kx/Button.jsx:28`; `src/lib/theme.js:31` | P2 | S | Hover sets the background to `actionHover` (3.2) |
| F14 | All | Type-scale drift: 196 arbitrary sizes (`text-[11px]` ×61, `[13px]` ×45, `[15px]` ×22, `[12px]` ×19, `[10px]` ×14…) and 30 inline `fontSize`; 10 px text at 14 sites, including the AI caveat and readout labels | `grep -rhoE "text-\[[0-9.]+px\]" src`; `FragranceBlendCalculator.jsx:1042`, `kx/ScaleDisplay.jsx:72,93`, `JournalRoom.jsx:310` | P1 | M | Named scale with a 12 px floor (3.3) |
| F15 | Home, Pricing, Library, Inventory | Instrument Serif (400 only) used for body prose at 14–18 px. Synthetic bold in 5 places (`font-serif` + `font-semibold`): Inventory oil names render smeared | `src/lib/theme.js:127` (`TYPE.lead`); `src/components/Inventory.jsx`, `Batches.jsx`, `ProLocked.jsx`, `JournalDue.jsx`; `screens/inventory__en-dark__375.jpg`, `home__en-light__375.jpg` | P1 | S | Serif only at 20 px or more, or as italic voice; `font-synthesis: none` (3.3) |
| F16 | Journal, Wardrobe, Orders | Room numerals collide: Journal "II" (hand-built, `JournalRoom.jsx:211-214`) = Wardrobe "II" (`wardrobe/Wardrobe.jsx:38`). Orders shows "VII" (`orders/OrderQueue.jsx:133`), though the M4 round said non-rooms carry no numeral. `RoomShell` stops at VI (`kx/RoomShell.jsx:9`) | `screens/journal__en-light__375.jpg`, `wardrobe__en-light__375.jpg`, `orders__en-light__375.jpg` | P1 | S | Owner to pick the numbering (7, Q4), then one source |
| F17 | Rooms | Room headers built three ways: `RoomShell` (Wardrobe, Atlas, Salon, Nose), `RoomHeader` (Bench, Orders, Inventory, Account), by hand (Journal). Atlas and Salon have no kicker and use the room name as the headline; the others use kicker + headline | `screens/rooms` above; `kx/RoomShell.jsx`, `kx/RoomHeader.jsx`, `journal/JournalRoom.jsx:209-216` | P1 | M | Journal onto `RoomHeader`; one kicker + headline rule (3.4) |
| F18 | Bench, header, footer, Journal | Under 44 px: info buttons 24×24 (18 on the Bench), Pro / "Free · Upgrade" 47×36 and 112×36 (every app page), Bench mode chips 34 px, "+ Save as preset" 25 px, "Adjust density assumptions" 16 px, cost inputs 38 px, milestone dots 36 px, footer links 24 px | `screens/findings.json` (sub-44 list per screen); `plan/Upgrade.jsx:53`; `calc/Source.jsx:33`; `states/interactions.json` (keyboard stops with sizes) | P1 | M | `.tap` utility (44 px min) and `.hit-44` for icons that stay small visually (3.5) |
| F19 | Sign-in | Google 343×42, email 343×38, Send magic link 343×40 | `screens/signin__en-light__375.jpg`; `findings.json` | P1 | S | 48 px, as `kx/Field` and `kx/Button` already are |
| F20 | Upgrade sheet (375) | Three-column table squeezes features to about 130 px (rows wrap to 6 lines); the only action comes after 14 rows | `src/components/plan/Upgrade.jsx:127,165`; `states/upgrade-sheet__en-light__375.jpg` | P1 | M | Sticky action in the sheet's foot; stacked rows under 640 px (4.9) |
| F21 | Orders | A failed first load shows the headline "No orders to make.", the empty card and a red line, with no Try again. The Journal shows a sentence and a text link: two patterns | `orders/OrderQueue.jsx:73,133,140,244`; `screens/error-orders__en-light__375.jpg` vs `error-journal__en-light__375.jpg` | P1 | S | Keep `rows` null on failure; one `kx/ErrorState` with a Try again button (3.4) |
| F22 | Bench readout | Copy glitch: "20% by volume (batch sized in mL / fl oz) · = 21.17% by weight" | `FragranceBlendCalculator.jsx:985`; `src/i18n/messages/en.js:1186` | P2 | S | One sentence: "Same as 21.17% by weight." (EN and AR) |
| F23 | All | Middle-dot strings despite the Phase 7 rule (no middle-dot meta strings): 30 in `en.js`, 31 in JSX ("No. 005 · WOODY", "Month 1 · Nov 30", densities line, "Free · Upgrade", footer "Hisham Shiboob · Kyphira") | `grep "·" src/i18n/messages/en.js`; `journal/JournalRoom.jsx:428,485` | P2 | M | Copy pass, EN and AR together (owner reviews AR) |
| F24 | Bench cost card | Empty fields show "0" / "0.00" placeholders that read as entered values | `screens/bench__en-light__375.jpg` (cost card) | P2 | S | Placeholder "—"; the unit stays as a suffix |
| F25 | Journal | Sort chips wrap to two rows at 375 ("Size" alone on the second) | `screens/journal__en-light__375.jpg` | P2 | S | One scrollable row, or a `kx/Segmented` with short labels |
| F26 | Wardrobe | Empty temperature stepper shows "°C" alone at the bottom right; it looks broken | `screens/wardrobe__en-light__375.jpg`; `kx/Stepper.jsx:45-53` | P2 | S | Show "—" when the value is blank |
| F27 | Atlas (375) | The Search button sits about 470 px below the field, after family, era and filters | `screens/atlas__en-light__375.jpg` | P2 | S | Submit on Enter plus a button beside the field; filters apply on change |
| F28 | Atlas (Arabic) | Family key "gourmand" shown raw | `screens/atlas-frag__ar-light__375.jpg`; `findings.json` latin list | P2 | S | Read the family label through `families.*` |
| F29 | Nose (375) | The AI notice box pushes the question box to about 690 px; the suggestion chips fall below the fold | `screens/nose__en-light__375.jpg` | P2 | S | One-line notice with "How the Nose works" disclosure (wording unchanged) |
| F30 | Search cards | The same bottle drawing on all 16 cards, and some cards blank where an image fails, so the grid can't be scanned | `screens/search__en-light__1280.jpg`; `states/search-detail__en-light__375.jpg` (column 4) | P2 | M | Family-tinted placeholder plus initials; fallback on image error |
| F31 | Public header (375) | Seven links wrap to two rows, about 180 px before content | `screens/home__en-light__375.jpg`, `library__en-light__375.jpg` | P2 | S | Language and theme into a "More" or the footer under 400 px |
| F32 | Search | Hover lift on note bubbles is not inside `motion-safe:`; accord bars use their own `hover:opacity-90` | `PerfumeSearch.jsx:200,185` | P2 | S | `motion-safe:hover:-translate-y-0.5`; hover by colour token |
| F33 | Links styled as buttons | "Open the calculator", "Blend this in the Calculator" and similar `<a>` primaries get no press response (`motion.css` presses only buttons and `a.mo-press`) | `src/motion/motion.css:68,163` | P2 | S | `kx/Button as="a"` adds `mo-press` |
| F34 | Error pages | "Popular API error" logged to the console on the Journal and Orders error states | `screens/findings.json` (errors, `error-*`) | P2 | S | Log quietly, or only on Search |
| F35 | Repo | Eight font packages installed but never imported (Hanken Grotesk, Newsreader, Noto Naskh, IBM Plex Mono, IBM Plex Sans Arabic, Lora, Poppins, Tajawal) | `package.json`; `grep` finds no import | P2 | S | Remove (install size only, no runtime change) |
| F36 | Card padding | Three card paddings for the same role: sheet `p-4 sm:p-6`, cost card `p-6`, Search detail `px-5 sm:px-8` | `FragranceBlendCalculator.jsx:796`; `calc/CostCard.jsx:60`; `PerfumeSearch.jsx` (detail header) | P2 | S | Two values only (3.5) |

Not findings, but worth knowing: in Search, "oud" lists Ariana Grande *Cloud* first, a substring match (`states/search-detail__en-light__1280.jpg`). That is ranking, not UI; see Q9.

---

## 3. System fixes

These solve many findings at once. Values marked **proposal** change a brand value and need your yes.

### 3.1 One selected state (F4, F5, F25)

| Token | Before | After, Paper | After, Soot |
|---|---|---|---|
| Selected fill | resin `#B8893A`, or ink `#1B1814`, or sand `#EBE6DA` (by component) | `--c-sel-bg` = resin `#B8893A` (unchanged colour) | `#D4924A` |
| Selected border | same as fill (invisible) or `#1B1814` | `--c-sel-line` = `actionText` `#7A581B` (5.75:1 on paper, 6.16 on card) | `#D4924A` (7.18 on soot) |
| Selected text | `onAmber` / `onInk` / `ink` | `onAmber` `#1B1814` (5.62:1 on the fill) | `#100E0A` (7.35) |
| Unselected | `cardHi` + `field` border | unchanged (`field` is 3.76:1 on paper) | unchanged |

The tab row's ink fill and the room tabs' underline stay: they are navigation, not choices. Everything with `aria-pressed` or `role="radio"` uses the three tokens.

**Alternative (proposal):** darken the resin fill to the existing `actionHover` `#A57A2E`: 3.43:1 on paper, 3.68 on card, 3.11 on sand, ink text 4.57:1. That passes without a border, but it changes the brand's brass. I recommend the border.

### 3.2 Hover (F13)

| | Before | After |
|---|---|---|
| Primary hover | `opacity: .9` | background `actionHover`: Paper `#A57A2E` (ink text 4.57:1), Soot `#E3A866` (existing tokens) |
| Secondary hover | none or `hover:bg-[var(--c-sand)]` (Stepper) | `sand` background, all secondaries |

### 3.3 Type scale (F14, F15)

Tailwind `fontSize` keys in `tailwind.config.js`, so arbitrary sizes can go:

| Token | Size / line | Face | Replaces |
|---|---|---|---|
| `text-micro` | 12 / 16, caps +0.12em (Arabic 13 / 20, no tracking, as `index.css:167` already does) | Sans | `text-[10px]`, `text-[11px]`, `fontSize: 10/11` |
| `text-caption` | 13 / 18 | Sans | `text-[12px]`, `text-[13px]` |
| `text-body-sm` | 14 / 20 | Sans | `text-sm`, `text-[14px]` |
| `text-body` | 16 / 24 | Sans | `text-[15px]`, `text-[16px]`, `fontSize: 17` prose |
| `text-lead` | 18 / 28 (phone), 20 / 30 (sm+) | Serif only at 20+, else Sans | `TYPE.lead` at `text-lg` |
| `text-title-s` | 22 / 28 | Serif | `text-[22px]`, card titles |
| `title`, `display` | unchanged (`TYPE.title`, `TYPE.display`) | Serif | — |

Rules:
- **Floor 12 px.** The readout's spaced labels go from 10 to 12.
- **Instrument Serif at 20 px or more**, or as italic voice at 18 or more. Prose under that is Instrument Sans.
- `.font-serif { font-synthesis: none; }`, and drop weight classes on serif text (Instrument Serif has one weight).
- Figures keep `tabular-nums` (`.font-mono`, unchanged).

### 3.4 Shared components

| Component | Status | Solves |
|---|---|---|
| `kx/Button` | exists; becomes the only primary and secondary (with `as="a"`, `mo-press`, `actionHover`, one disabled style) | F11, F12, F13, F33 |
| `kx/Segmented` | **new**, built from `Chip`'s states and the 3.1 tokens: `role="radiogroup"`, 44 px min, roving tabindex, wraps or scrolls (prop) | F4, F5, F25; Bench bottle, strength, modes, margin, friend price, date, Journal sort, Orders mix, onboarding |
| `kx/RoomHeader` | exists; Journal moves onto it. Numerals from one map (`ROOM_NUMERALS` next to `src/routes.js`), none for non-rooms | F16, F17 |
| `kx/ErrorState` | **new**: sentence + `kx/Button` Try again + offline wording (`app.load.*`, existing strings) | F21 |
| `kx/Field`, `kx/Stepper` | exist; selects and the sign-in input move to `Field` (48 px). Stepper shows "—" when blank | F10, F19, F26 |
| `kx/FragranceCard` | exists; family-tinted placeholder | F30 |

### 3.5 Spacing and targets (F18, F36)

- `.tap`: `min-height: 44px; min-width: 44px` (a utility in `index.css`).
- `.hit-44`: `position: relative` plus an `::after` 44×44 centred hit area, for icons that should stay 24 px visually (`calc/Source.jsx`'s "i", milestone dots, the stepper's info).
- Pro badge 36 → 44 px tall (`plan/Upgrade.jsx:53`).
- Card padding: 16 px on phones, 24 px from `sm`. Section gaps: 24 / 40 px. These are already the most common values; the outliers listed in F36 move to them.

### 3.6 Accord palette (F2, F3), proposal

Keep hue families so accords stay tellable, but pull saturation into the stone and brass range: chroma at most about 45 % of today's, lightness bands chosen so either ink passes 4.5:1. `inkOn()` picks by contrast (testable in `fragranceStyle.test.js`). The exact ten values go to you as swatches before any change.

---

## 4. Room-by-room plan (Bench first)

### 4.1 Bench (`/bench`, `src/components/FragranceBlendCalculator.jsx`, `calc/*`)
- **Above the fold on desktop (F8).**
  - The Bench's `RoomHeader` goes compact: kicker and headline on one line, about 64 px instead of 130.
  - The resting batch and orders become the short rows phones already use (`row` prop on `RestingLine` and `OrdersCard`) at every width.
  - The rename notice moves under the tab row as a one-line dismissible bar, already dismissible.
  - Target: the name field above 600 px at 1280×800.
- **Tablet (F9):** the pinned result strip stays until `lg` (1024). From `lg`, the sticky readout takes over. No 768–1023 gap.
- **Controls (F4, F5, F10, F18):**
  - Bottle, strength, modes, margin, friend price and date move to `kx/Segmented`.
  - The Family select becomes 48 px.
  - Mode chips grow from 34 to 44 px.
  - "+ Save as preset" and "Adjust density assumptions" get 44 px rows.
  - The info "i" gets `.hit-44`.
- **Buttons (F11, F12):** Log, Save formula, Advise, Pour along and Retry move onto `kx/Button`. Disabled Log keeps its reason line (`calc.logNeedsName`).
- **Copy (F22, F24):** the basis line becomes one sentence; cost placeholders become "—".
- Unchanged on purpose: the LCD readout, the flacon, the owner's phone layout from H1/H2.

### 4.2 Journal (`/journal`, `journal/JournalRoom.jsx`)
- Header onto `RoomHeader` with the agreed numeral (F16, F17).
- Sort row as `kx/Segmented` in one scrollable row (F25).
- Milestone dots get `.hit-44` (F18).
- Error state onto `kx/ErrorState`: the Try again link becomes a button (F21).
- Middle dots in "No. 005 · WOODY" and "Month 1 · Nov 30" become sentences (F23).

### 4.3 Orders and Inventory (`orders/OrderQueue.jsx`, `Inventory.jsx`)
- Orders: a failed load no longer claims "No orders to make" (F21).
- Numeral per Q4 (F16).
- Inventory: oil names from synthetic serif bold to Sans medium (F15).
- Mix choice ("One mix / Separate bottles") as `kx/Segmented` (F4).

### 4.4 Search (`PerfumeSearch.jsx`)
- Phase A contrast fixes (F1, F2).
- Then the accord palette (F3), the card placeholder (F30), and hover by token, motion-safe (F32).
- The detail's inline `fontSize` (14 sites) moves to the scale (F14).

### 4.5 Library and guides (`src/site/GuidePage.jsx`, `GuidesIndex.jsx`)
- Drop cap in `actionText` (F6).
- Guide contents rows 37 → 44 px (F18).
- Lead text per the serif rule (F15).

### 4.6 Wardrobe (`wardrobe/*`)
- Stepper blank state (F26).
- Occasion chips onto `kx/Segmented` (F4).

### 4.7 Atlas (`atlas/*`)
- Pyramid label contrast (F7).
- Search beside the field on phones (F27).
- Arabic family label (F28).
- Header kicker rule (F17).

### 4.8 Salon and Nose (`salon/*`, `nose/Nose.jsx`)
- Header kicker rule (F17).
- The Nose's notice as one line with a disclosure (F29). The legal wording is unchanged.

### 4.9 Auth, onboarding, pricing, upgrade, account
- Sign-in controls to 48 px (F19).
- Onboarding choices on `kx/Segmented` (F4).
- Upgrade sheet (F20): a sticky foot with price and "Start 14-day free trial". Under 640 px each row reads "Feature" with "Free: — · Pro: ✓" beneath (the copy is the existing `COMPARE_ROWS` / `compareCell()`).
- Account: selects on `Field`; nothing else.

### 4.10 Public site
- Header on phones (F31).
- The footer's middle dot (F23).
- Home lead per the serif rule (F15). This is the most visible type change; it is in the risks.

RTL: every change uses logical properties and `kx/*` pieces that already mirror. `kx/Segmented`'s roving focus follows `dir`. The Arabic light 375 shots are the baseline to compare against.

---

## 5. Motion spec

All values are the existing tokens (`src/motion/config.js`, `docs/redesign/motion/GRAMMAR.md`): fast 150 ms, base 250 ms, slow 600 ms, ambient 2000 ms; ease-out `cubic-bezier(.22,1,.36,1)`, in-out `cubic-bezier(.65,0,.35,1)`. Nothing new is proposed. These are the states each interaction must have, and where they are missing today.

| Interaction | Duration / ease | States | Gap today |
|---|---|---|---|
| Button press | instant translate 1 px, scale .985 on fast | rest, hover (`actionHover`), pressed, focus ring, disabled (sand / dim), busy (label "Saving…", `aria-busy`) | Link-primaries don't press (F33); hover is opacity (F13); three disabled looks (F11) |
| Segmented choice | colour on fast / ease-out; no thumb slide (choices change in place) | rest, hover (sand), selected (3.1 tokens), focus, disabled | Five looks today (F4) |
| Stepper hold | repeat per `kx/Stepper` (existing), value change instant | rest, pressed, held, limit (disabled end) | Blank value (F26) |
| Calculator figures | none (rule 6); LCD per `BENCH_MOTION` | — | — |
| Sheet / menu | in on base / ease-out from the edge, out on fast | opening, open, leaving | Upgrade sheet has no sticky action (F20) |
| Room change | View Transition, base / in-out, 16 px by `--mo-dir`; reduced motion is a cut | — | — |
| List load | `kx/ListSkeleton`, sweep on ambient; still under reduced motion | loading, loaded, empty (settle on base), error | Orders error shows the empty state (F21); Search detail has no skeleton |
| Error arrival | `kx-settle` on base | error + action | Journal's action is a link, Orders has none (F21) |
| Saved | `kx/SaveState` on base | working, saved, queued, failed | — |
| Hover lift (cards, bubbles) | fast / ease-out, `motion-safe:` only | rest, hover, focus | Note bubbles move under reduced motion (F32) |

Measured: animations running on `/bench` and `/journal` with motion on are only the progress mark; layout shift 0 (`states/interactions.json`, steps "motion-on").

---

## 6. Roadmap

### Phase A: quick wins (under 1 day, no visual redesign)

| Item | Files | Acceptance |
|---|---|---|
| A1 Search detail colours (F1) | `src/components/PerfumeSearch.jsx` | axe 0 colour-contrast on Search detail in Paper and Soot at 375 and 1280 (re-run `interactions.mjs`) |
| A2 `inkOn()` by contrast (F2) | `src/lib/fragranceStyle.js`, new test | Every accord colour gives ≥4.5:1 text (unit test); axe 0 on accord bars |
| A3 Drop cap and pyramid labels (F6, F7) | `src/index.css`, `src/components/atlas/Pyramid.jsx` | Drop cap ≥3:1 on Paper; axe 0 on `atlas-frag` Soot |
| A4 Selected border (F5) | the selected styles in `calc/StrengthTiers.jsx`, the Bench bottle buttons, `Onboarding.jsx`, `selector/Choices.jsx` | Every selected cue ≥3:1 against its surface (contrast test in `theme` tests) |
| A5 Orders error (F21) | `src/components/orders/OrderQueue.jsx` | With `/api` 500: no "No orders to make", a Try again button that reloads; e2e in `order-queue.spec.js` |
| A6 Targets that are one class away (F10, F18, F19) | `plan/Upgrade.jsx` (badge), `calc/Source.jsx`, `AuthGate.jsx`, Family select, Bench mode chips | `capture.mjs` reports none of these under 44 px at 375 |
| A7 Basis-line copy and cost placeholders (F22, F24) | `FragranceBlendCalculator.jsx`, `en.js`, `ar.js` (AR as draft) | One sentence, no "· ="; placeholders "—" |
| A8 Stepper blank and serif bold (F15 part, F26) | `kx/Stepper.jsx`, `index.css`, the 5 files in F15 | No synthetic bold; blank stepper shows "—" |

### Phase B: system (2–4 days)

| Item | Files | Acceptance |
|---|---|---|
| B1 Type scale tokens + migration (F14, F15) | `tailwind.config.js`, `src/lib/theme.js` (`TYPE`), then room files | `grep "text-\[[0-9]+px\]" src` returns only `src/dev/`; no text under 12 px (Arabic 13) |
| B2 Selected tokens + `kx/Segmented` (F4, F25) | `src/lib/theme.js`, `tailwind.config.js`, new `src/components/kx/Segmented.jsx`, users listed in 3.4 | One selected look across the Bench, Journal, Orders, onboarding, Wardrobe; keyboard arrows move selection; axe 0; existing e2e selectors (`aria-pressed`) still pass or are updated in the same commit |
| B3 `kx/Button` everywhere (F11, F12, F13, F33) | `kx/Button.jsx` (`actionHover`, `mo-press` on `as="a"`), the 48 primaries | `grep "background: COLORS.amber"` only in `kx/` and drawings |
| B4 Room headers (F16, F17) | `kx/RoomHeader.jsx`, `kx/RoomShell.jsx`, `journal/JournalRoom.jsx`, `orders/OrderQueue.jsx`, one numeral map | Each room's numeral unique; Journal header is `RoomHeader`; screenshots of all rooms side by side line up |
| B5 `kx/ErrorState` (F21) | new `kx/ErrorState.jsx`, Journal, Orders, Batches, Inventory | Same look and Try again on all four with `/api` 500 |
| B6 Middle-dot copy pass (F23) | `en.js`, `ar.js`, JSX at `journal/JournalRoom.jsx:428,485`, `calc/OilHistory.jsx:40`, `salon/Compose.jsx:125`, footer | `grep "·" src/i18n/messages/en.js` only in family sub-lines (owner's content) |
| B7 Cleanup (F34, F35, F36) | `package.json`, card paddings | Build unchanged in size; padding values limited to two |

### Phase C: room reworks (4–6 days)

| Item | Files | Acceptance |
|---|---|---|
| C1 Bench above the fold, tablet strip (F8, F9) | `FragranceBlendCalculator.jsx`, `journal/RestingLine.jsx`, `orders/OrdersCard.jsx`, `kx/RoomHeader.jsx` (compact) | 1280×800: name field top < 600 px with a resting batch and orders; 768: a result strip is visible while editing strength; `bench-phone.spec.js` still passes |
| C2 Search detail and catalogue cards (F3, F30, F32) | `PerfumeSearch.jsx`, `fragranceStyle.js`, `kx/FragranceCard.jsx` | Owner-approved palette; no blank cards when an image fails; axe 0 |
| C3 Upgrade sheet on phones (F20) | `plan/Upgrade.jsx` | At 375 the trial action is visible without scrolling; rows ≤3 lines |
| C4 Atlas phone search, Nose notice, public header (F27, F29, F31) | `atlas/Search.jsx`, `nose/Nose.jsx`, `SiteChrome.jsx` | Atlas: submit within one screen of the field; Nose: question box above 500 px at 375; header one row at 375 |

Every phase: `npm run lint`, `npm test`, the room's e2e specs, `a11y.spec.js`, and re-run `docs/redesign/audit/capture.mjs` against the build, comparing with this baseline. `visual.spec.js` baselines (macOS) will need regenerating after B1, B2 and C1.

---

## 7. Risks and open questions

**Questions for you**

1. **Default theme.** Your brief says "dark editorial", but the repo's standing decision (`docs/redesign/PHASE-1.md`, decision 4) keeps Paper (light) as the default. Keep Paper as the default?
2. **Theme names.** The UI says "Light / Dark" (header, More sheet). Your brief calls them Paper and Soot. Rename the labels (EN and AR strings only)?
3. **Resin fill (3.1).** Keep `#B8893A` and add an `actionText` border on selected states (recommended), or darken the fill to `#A57A2E`?
4. **Room numerals (F16).** Seven places, six numerals: Bench I, Journal II, Wardrobe II, Library III, Atlas IV, Salon V, Nose VI, Orders VII. Which order, and does Orders (a Bench tool) keep a numeral?
5. **Accord palette (3.6).** May I mute it? It changes how the catalogue looks.
6. **Serif for body text (F15).** The home lead and the Pricing card description are serif at 17–18 px today. Move them to Sans, or keep serif at 20 px?
7. **Brief versions.** `docs/Kyphira_Brief_v8.md` is the animation pass brief, not a brand brief. Is there a newer brand brief I should read?
8. **Arabic display face.** The repo uses Reem Kufi for Arabic headings (`src/index.css:45`, `tailwind.config.js`), which your brief's font list doesn't mention. Keep it?
9. **Search ranking** ("oud" → *Cloud* first): in scope for this round or not?
10. **Screenshots in git.** `docs/redesign/audit/` holds 25 MB of JPEGs. Commit them, or keep them local like earlier audits (`OUTPUTS/`)?

**Risks**

- **B3 touches 60 files.** Migrate room by room, one commit each, with that room's e2e specs. Some specs select by inline style or text and will need updating in the same commit.
- **`kx/Segmented` changes semantics** (buttons with `aria-pressed` become radios). Screen-reader wording changes; the e2e `screen-reader.spec.js` needs updating, and a real VoiceOver pass is still owner-side.
- **Copy changes (F22, F23)** need Arabic drafts and your review, as every round has.
- **The type migration (B1) is visible on every page.** I'll send before/after shots of Home, Bench and Journal before migrating the rest.
- **Limits of this audit:**
  - Headless Chromium only: no real phone, no WebKit pass, no screen reader.
  - Fake session data, not your production rows.
  - Motion judged from code, tokens and running animations, not recorded film.
  - Arabic checked in light at 375 px only.
