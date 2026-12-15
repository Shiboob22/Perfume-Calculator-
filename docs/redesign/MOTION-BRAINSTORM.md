# Kyphira motion brainstorm

2026-12-05, branch `motion-lab`. A proposal, not a build: nothing here changes a live screen. Prototypes of three concepts run at `/lab/motion` under `vite dev` only.

Read first: `src/brand.js`, `src/lib/theme.js` (`MOTION`), `src/motion/config.js` (`TOKENS`), `tailwind.config.js`, `docs/Kyphira_Brief_v8.md`, `docs/redesign/motion/GRAMMAR.md`, `docs/redesign/motion/INVENTORY.md`, `docs/redesign/MOTION-SPEC.md`, `docs/plans/2026-11-23-room-motion-design.md`, `docs/redesign/UI-UX-POLISH-PLAN.md` (section 5).

## 0. What already exists

Kyphira is not starting from zero. Motion phases M0 to M6 shipped a grammar with tests, and the home page already runs a scroll scene. A brainstorm that ignored this would propose things the product has, or undo decisions the owner made. The short version:

| Piece | Where | State |
|---|---|---|
| Tokens: fast 150, base 250, slow 600, ambient 2000 ms; ease-out `cubic-bezier(.22,1,.36,1)`, in-out `cubic-bezier(.65,0,.35,1)`; stagger 60 ms × 8; distances 4/8/16/32 px | `src/motion/config.js` (`TOKENS`), mirrored in `src/lib/theme.js` (`MOTION`), written as `--mo-*` / `--dur-*` by `tailwind.config.js` | On. Pinned by `src/motion/grammar.test.js` |
| Ten rules (transform/opacity only, exits faster, text never left half-transparent, fold never animates, calculator figures never animate, every animation has a reduced form, direction follows the page, capped stagger, no literal ms) | `docs/redesign/motion/GRAMMAR.md` | On, tested |
| Site primitives: `Reveal`, `Stagger`, `TextReveal`, `Light`, `Magnetic`, `Tilt`, `CountUp`, `Progress` | `src/motion/components.jsx`, `pointer.jsx`, `motion.css` | On (`motion` flag) |
| Room-to-room View Transitions with direction, one shared element (`mo-share`), scroll memory | `src/motion/carry.js`, `nav.js` | On |
| Press, save state, sheets with exits, sliding room rule | `kx/SaveState`, `kx/Sheet`, `.kx-bar-ind` | On |
| Skeletons, FLIP reorders, optimistic notes | `kx/ListSkeleton`, `src/motion/flip.js` | On |
| The signature: a logged batch is filed into the Journal (900 ms arc); Journal Ready day | `src/motion/signature.js`, `src/lib/journal.js` | On |
| Motion setting Full / Calm / Off, before first paint | `src/motion/level.js`, `MotionSetting.jsx` | On |
| Home scroll scene "The Compounding": reading hero, pinned weighing (`.wg`, 360svh, CSS `view()` with a 388 B JS fallback), canvas smoke that follows scroll velocity and the kyphi chant, horizontal rooms strip (wide screens), hand-off | `src/site/compounding/` | On (`compounding` flag) |
| Brand films (incense, sandstone, perfumery, atomiser), lazy, poster under reduced motion, pause button | `src/site/Imagery.jsx` `Film` | On (`imagery`) |
| Lenis smooth wheel on the home page | `src/motion/smooth.js` | On (`motion`) |
| GSAP room scenes (Flip lists, Atlas pyramid, Salon pages, Bench rows) | `src/motion/gsap/` | **Built, switched off by the owner on 2026-11-24** (`roommotion`) |
| 3D pour hero (three.js) | `src/site/compounding/hero3d/` | Built, off |
| Bench LCD roll, flacon pour | `kx/ScaleDisplay`, `kx/Flacon`, `kx/benchClock` | On; owner's constants |

Installed: `gsap` 3.13.0, `lenis` 1.3.26, `three` 0.160.1. Nothing new is needed for anything below.

### Gaps the audit found

1. **The landing never shows time.** Maceration (the 90-day rest, the five notes) is what the Journal is for and what separates Kyphira from a calculator, and the home page says nothing about it.
2. **The kyphi origin sits near the foot of the page** (the sandstone band), after the guides. The story starts at the end.
3. **The Bench's ratio bar animates `width`** (`RatioBar` in `src/components/Bottle.jsx`, through `.fill-anim`, which transitions `width` and `height`; 8 uses). That breaks rule 3 and costs layout on every keystroke.
4. **The Nose's thinking state is three dots.** INVENTORY promised "the accord-gathering moment in M4"; it was never built.
5. **The owner switched off the GSAP room scenes.** Read as a brief: in the rooms, less is wanted, not more. Every in-app concept below is CSS and smaller than what was turned off.
6. **Missing footage:** the pour and raw-ingredients push-in films are not in `public/media/` (there are incense, sandstone, perfumery and atomiser films, and stills of the bench, dropper and raw slate). Concepts that want them say so and fall back to a still.

## 1. Motion principles

Five, for Kyphira only. They sit on top of the ten rules in GRAMMAR.md; they do not replace them.

1. **Smoke rises, liquid settles, time is linear.** Upward means release (smoke, a heading leaving). Downward means arrival (a pour, an answer set down). A scroll that stands for days moves at a constant rate: no easing on time.
2. **The scroll is the clock.** On the landing, every story beat is a pure function of scroll position. It reverses perfectly and stops when the reader stops. Scrubbed scenes use `linear` timing; the hand is the easing.
3. **Numbers arrive at once; matter follows.** On the Bench, a figure is right in the same frame as the input. Only the bar, the flacon and the meniscus travel, and they retarget from where they are.
4. **Show off around the tool, never in front of it.** The landing can be cinematic. Inside a room, motion answers what the user did, and nothing else moves.
5. **The page reads in either direction.** Anything that travels along the line of reading takes `--mo-dir`. Arabic headings move by whole words or lines, never letters.

## 2. Motion tokens (extensions)

Keep every existing token. Add these to `TOKENS` in `src/motion/config.js` (and the tests), only when a concept that needs them ships.

| Token | Value | For |
|---|---|---|
| `--mo-ease-scrub` | `linear` | Every scroll-driven animation (principle 2). Today the scenes spell `linear` by hand |
| `--mo-drift` | 8000 ms | Smoke and haze loops. Slower than `ambient` on purpose: smoke that loops in 2 s reads as a screensaver. Still under reduced motion |
| `--mo-dry` | 1200 ms (2 × slow) | Colour-only settles: a saved word going from resin to ink, "ink drying". Text stays fully opaque |
| `--mo-blur` | 10 px | The most a dissolving heading blurs (smoke edge). Only on text that is leaving or arriving in a scrub, never at rest |
| Ranges | `enter: entry 0% cover 35%`, `pin: contain 0% contain 100%` | `animation-range` presets for `view()` timelines |
| `--mo-range-step` | 4 % | Stagger between siblings on a scroll range (the scroll equivalent of the 60 ms step) |
| `parallax` | near +24 px, far −24 px | The most any parallax layer travels. Off under Calm, low power and reduced motion |
| `pinMax` | 360svh | The longest a pinned beat may hold (the weighing already uses 360svh). Anything longer is two beats |

## 3. Concept catalogue

Wow and effort are 1 to 5. Cost is on a mid-range Android. RM = reduced motion.

### Landing

| # | Concept | Idea | Where | Mechanic | Metaphor | Technique | Mobile | RM fallback | Cost | Wow / effort |
|---|---|---|---|---|---|---|---|---|---|---|
| L1 | **Origin: smoke into the word** | As the hero scrolls away, "Kyphi." dissolves upward into the incense smoke and "Its recipe was cut into stone." rises out of it | Top of the landing, the first beat after the fold | Pinned 260svh, `view()` scrub: clip-path eats the line from below, translateY, blur to 10 px; the film scales 1 → 1.14 | Kyphi burning: the word becomes the smoke | CSS scroll timeline + `scrollFallback` (existing); `incense.mp4` | Same, pinned (sticky, native scroll) | No pin; both lines stacked over the poster | Med (one 720p film) | 4 / 2 |
| L2 | **Edfu raking light** | A low light sweeps across the sandstone relief as you pass it; the inscription line reveals behind it | The kyphi band | `view()` scrub: a radial gradient layer translates across, text clip-path follows it | Light finding carved stone | CSS; `sandstone.mp4` or still | Same, shorter range | Still, lit | Low | 3 / 2 |
| L3 | **The weighing, refined** (exists) | Keep the pinned weighing; add the oil and alcohol as two columns that rise by scaleY under the counter | `.wg` | Existing `wg-*` keyframes; two new layers | Two liquids, one number | CSS | Same | Stacked blocks (exists) | Low | 2 / 1 |
| L4 | **Ninety days** | Scroll is the rest: the fill runs from Day 0 to Day 90 at the real day positions, the liquid deepens and its haze clears, one note per milestone | New beat after the weighing | Pinned 320svh, `view()` scrub, notes on their own ranges | Patience; time made visible | CSS only, inline SVG | Same | No pin; bottle at day 90, all five notes listed | Low | 4 / 2 |
| L5 | **Rooms shelf** (exists) | Keep the horizontal plates (wide screens); add a slight depth parallax per plate | `.rs` | Existing `rs-slide`; per-plate translate | A shelf of bottles in a cellar | CSS | Grid (exists) | Grid | Low | 2 / 1 |
| L6 | **Smoke clears into the header** | As the hero leaves, the header's ground goes from clear to solid and its hairline draws | Public header | `scroll()` timeline on the root, opacity and scaleX | Smoke clearing, the room coming into focus | CSS | Same | Header solid from the start | Low | 2 / 1 |
| L7 | **The invitation: a label is written** | Free and Pro arrive as two bottle labels; the label's rules draw and "No. 001" writes in your language | Pricing band and Pricing page | `view()` entrance (once): stroke-dashoffset, clip-path on the number | The first batch you will log | CSS, SVG | Same | Drawn labels | Low | 3 / 2 |
| L8 | **Raw materials push-in** | A slow push into the raw materials as the sixteen names drift past in two parallax layers | Before the weighing, or the Atlas teaser | `view()` scrub: scale 1 → 1.08, two text layers at ±24 px | Ingredients, closer | CSS; needs the push-in film (missing), the `raw-slate` still meanwhile | One layer only | Still, names as a list | Med | 3 / 3 |
| L9 | **Mist resolves** | The atomiser film's mist settles as the final call appears beside it, not over it | Before the final CTA | `view()` entrance: the film's filter blur 12 → 0 (the film, never the text) | Spray, then wear | CSS; `atomiser.mp4` | Same | Poster, sharp | Med | 2 / 2 |

### In the app

| # | Concept | Idea | Where | Trigger | Metaphor | Technique | Mobile | RM fallback | Cost | Wow / effort |
|---|---|---|---|---|---|---|---|---|---|---|
| A1 | **Ratio fills** | Figures change in the input's frame; only the oil bar travels, by scaleX, with a meniscus line that slides with it; "1 : x" settles | Bench readout (`RatioBar`) | Any input change | Oil poured against alcohol | CSS transition on `transform` (fixes gap 3) | Same | Bar jumps | Low | 3 / 1 |
| A2 | **Room name carries** | The room's name travels from the bar or tab into the room header on a room change | Every room | View Transition, existing `mo-share` | Walking from one room into another | View Transitions (exists) | Bar to header | Cut | Low | 2 / 1 |
| A3 | **Accords gathering** | While the Nose thinks, the words of your question that name accords drift up like smoke, then gather into the first answer's accord bar | Nose | Request start to first result | Smoke condensing into a scent | CSS keyframes on `drift`; one hand-off to the result | Same | "Thinking" line, still | Low | 4 / 2 |
| A4 | **Answer set down** (exists) | Keep the Wardrobe's answer from above; add a shadow that grows under it (opacity only) | Wardrobe | Answer arrives | A bottle placed on the shelf | CSS | Same | Placed | Low | 2 / 1 |
| A5 | **Pyramid draws, in CSS** | Top, heart and base bands draw in order as the fragrance page scrolls in; no GSAP | Atlas fragrance page | `view()` entrance, once, `--mo-range-step` | Notes opening over time | CSS (replaces the switched-off GSAP version) | Same | Bands drawn | Low | 3 / 1 |
| A6 | **Ink drying** | A saved note's words go from resin to ink over `dry`; nothing moves | Journal, quick note, Salon composer | Save confirmed | Ink drying on the page | CSS colour transition | Same | Ink at once | Low | 2 / 1 |
| A7 | **Empty bottle** | An empty state's outlined flacon fills to a meniscus once (slow), then stays still; its call to action is the next step | Journal, Orders, Inventory, Wardrobe empty states | First view | An empty bottle waiting | CSS, SVG | Same | Filled line, still | Low | 2 / 1 |
| A8 | **Smell today, a single breath** | The day's owed card glows once when it arrives (opacity of a resin halo), no loop | Journal, Smell today | First render of the day | A scent strip lifted | CSS | Same | No glow | Low | 2 / 1 |
| A9 | **Pour along meniscus** | In Pour along, the target band on the scale is a liquid line that the reading rises into; landing in the band settles it | `BenchMode.jsx` | Scale reading | Liquid reaching the line | CSS transform on the existing reading | Same | Line, no rise | Low | 3 / 2 |

17 concepts: 9 on the landing, 9 in the app (L3 and L5 refine what exists).

## 4. Technique choices

In this order, as the brief asks:

1. **CSS scroll-driven animations** for every landing beat (L1, L2, L4, L6, L8): they run off the main thread, reverse by construction and cost no script. Where `animation-timeline` is missing (Firefox today, older Safari), the existing `scrollFallback()` (`src/site/compounding/fallback.js`, one passive listener) writes `--pp` and the same keyframes run paused at that point. The prototypes reuse it as is.
2. **View Transitions** for room changes and the room name carry (A2): already built, with a cross-fade fallback.
3. **CSS transitions and keyframes** for every in-app concept (A1, A3 to A9). The owner turned off GSAP in the rooms; none of these needs it.
4. **Installed libraries:** Lenis stays on the home page only (it exists). GSAP is not needed for any concept here; its kit stays for the day the owner wants `roommotion` back.
5. **No new dependency.**
6. **No WebGL.** The 3D pour exists and stays off; nothing here depends on it. The smoke in L1 is the owner's film, not a shader.

## 5. Top 5

| Rank | Concept | Why it won |
|---|---|---|
| 1 | **L4 Ninety days** | Fills the biggest gap: the landing never shows time, and time is the product's reason to exist beyond a calculator. CSS only, no film, cheap on any phone. Mirrors the Journal's real milestones, so it promises nothing the app does not do |
| 2 | **L1 Origin** | Moves the name's story to the top, where it belongs, using footage the owner already has. The strongest first impression for the least new code |
| 3 | **A1 Ratio fills** | The Bench is where people spend their time. It fixes a rule-3 violation, makes the pour feel physical, and proves the rule that figures never wait (measured: 11 to 12 ms from input to painted frame) |
| 4 | **A3 Accords gathering** | Turns the Nose's wait (often seconds) into meaning: the user sees their own words become a scent. Promised in INVENTORY, never built |
| 5 | **L7 The invitation** | Closes the arc on the product's own signature (a numbered batch), so the call to action looks like the first thing you will make, not a price table |

### Storyboards

**L1 Origin** (pinned 260svh; progress is the share of the pinned stretch)

| Scroll | What happens |
|---|---|
| 0 % | "Kyphi." and "The incense of ancient Egypt." over the smoke film at 45 % opacity. In place on load (rule 5) |
| 0 to 18 % | Only the film moves: it starts to scale and brighten |
| 18 to 48 % | The heading is eaten from below by the rising smoke (clip-path), lifts 28 px and blurs to 10 px. Gone by 48 % |
| 46 to 70 % | "Its recipe was cut into stone." rises out of the smoke, bottom edge first, sharpening as it comes |
| 76 % | The second line is whole and sharp; "Kyphira weighs yours, one drop at a time." under it |
| 76 to 100 % | Hold. The film reaches scale 1.14 and 90 % opacity. A hairline at the foot fills across the whole stretch (from the right in Arabic) |
| Back up | Everything reverses exactly |

**L4 Ninety days** (pinned 320svh; the fill runs from 5 % to 95 %, day d at 5 + 90 × d/90 %)

| Scroll | What happens |
|---|---|
| 0 to 5 % | Pale liquid, a cloud of haze in it. "Day 0. Logged. The bottle starts its rest." |
| 5 to 12 % | The rail fills to Week 1; the deep layer begins to show |
| 12 to 19 % | Week 1's tick lifts as the fill passes it. "Week 1. First note due." |
| 19 to 35 % | Week 2, then Month 1. The haze is half gone by Month 1 |
| 35 to 95 % | The long middle: most of the rest is waiting, and the scroll makes you feel it. Month 1's note holds |
| 95 % | Day 90. The deep layer is whole, the glow at full. "Day 90. Ready. Your notes show where it peaked." stays to the end |
| Any point | At most one note on screen; the rail says where you are |

The deepening colour and the clearing haze are a visual metaphor, not a claim about chemistry (owner to confirm the metaphor reads that way; the handbooks say nothing about maceration).

**A1 Ratio fills** (triggered; times from the input)

| Time | What happens |
|---|---|
| 0 ms | Input (a size button, a strength, a keystroke). Figures and "1 : x" are new in the same render |
| ≈ 12 ms | Painted (measured in the lab). Nothing the user reads has moved |
| 0 to 250 ms | The oil bar scales from its current share to the new one (base, ease-out); the meniscus slides with it; "1 : x" settles up 4 px |
| Mid-flight input | Both retarget from where they are, no restart |
| Reduced motion | The bar jumps; nothing else changes |

**A3 Accords gathering** (triggered; not prototyped)

| Time | What happens |
|---|---|
| 0 ms | Ask. The question stays readable; "Thinking" in words (live region) |
| 0 to 2 s | Up to six accord words found in the question (the existing accord list, client side) drift up from the question on `drift`, each at its own pace, faint |
| First result | The words travel to the first card's accord bar and fade into it (base, in-out); the card arrives with its existing `Stagger` |
| Error | The words fall back into the question; the error says what to do |
| Reduced motion | The "Thinking" line only |

**L7 The invitation** (entrance once; not prototyped)

| Scroll | What happens |
|---|---|
| Card enters (entry 0 to 35 %) | Two labels: Free and Pro. Their rules draw (stroke offset, slow) |
| Then | "No. 001" writes in the page's language, by clip-path in the reading direction; prices are already there |
| Reduced motion | Drawn labels |

## 6. Landing scroll map (proposed order)

The brief's arc, with one change: **time comes before the rooms**. Weighing and waiting are one act (you mix, then it rests), and the rooms are what you get, which leads straight into the plans.

| # | Section | Beat | Concept | Length |
|---|---|---|---|---|
| 1 | Hero (exists) | The reading and the live bench card, in place on load | As today | 88svh |
| 2 | Origin | Smoke rises from kyphi; the recipe was cut into stone | L1 (+ L6 on the header) | 260svh pinned |
| 3 | The craft | Concentrate meets alcohol, measured by weight | L3 (the weighing, refined) | 360svh pinned (exists) |
| 4 | Time | Ninety days, five notes | L4 | 320svh pinned |
| 5 | The rooms | The six rooms on a shelf | L5 (exists) | 310svh pinned, wide only |
| 6 | Proof | Principles, the quote, the guides | Existing reveals | Static |
| 7 | The invitation | Free and Pro as two labels | L7 | Static + entrance |
| 8 | FAQ, folio | — | Existing | Static |

Four pinned beats on a wide screen is the most the page should hold; on phones the rooms strip is already a grid, so three. If the page feels long in review, L1 shortens to 200svh before anything is cut. The kyphi band (sandstone film, the chant's Listen button) moves up into the Origin beat; the chant's behaviour does not change.

## 7. In-app motion map

| Room | Today | Add | Do not add |
|---|---|---|---|
| Bench | LCD roll, flacon pour, signature on log, press, save states | A1 ratio fills; A9 meniscus in Pour along | Anything on the figures; GSAP row scenes (off by the owner) |
| Journal | Skeletons, FLIP sorts, Ready day, curve draw | A6 ink drying on save; A7 empty bottle; A8 one breath on Smell today | Looping glows |
| Library | Tab rule, settle, FLIP filter, reading hairline | Nothing | Lenis (owner kept native scroll in rooms) |
| Wardrobe | Answer set down | A4 shadow under the answer; A7 empty | Word-by-word answers (cut with `roommotion`) |
| Atlas | Card name into the page | A5 pyramid in CSS | Card-to-page `Flip.fit` |
| Salon | Header rise | A6 on the composer | Page turns |
| Nose | Results in order of match | A3 accords gathering | Anything inside the live region |
| Selector | Progress bar | Nothing new | Step slides (cut by the owner) |
| All rooms | Directional View Transitions, room rule | A2 room name carries | Parallax, bounce |
| Loading / empty / success | `ListSkeleton`, `kx-settle`, `SaveState`, signature | A7 empty bottle, A6 ink drying | New spinners |

## 8. Performance budget and testing plan

**Budget**

- First script: unchanged. Every concept here is CSS; landing beats add about 3 to 4 KB of CSS gzipped in total (the three prototypes together are 5.6 KB of unminified CSS).
- Films: at most one playing at a time; 720p H.264, no audio, ≤ 1.5 MB, AVIF poster, mounted within 300 px of the screen (the existing `Film`). Poster only under Save-Data, low power or reduced motion.
- Main thread during a scrub: 0 ms of script where `animation-timeline` exists; one rAF write per frame in the fallback.
- Animated layers on screen at once: at most 3 (film, one text layer, one decorative layer).
- Bench: input to painted figure ≤ 16 ms (lab: 11 to 12 ms); INP ≤ 200 ms on a mid-range phone at 4× CPU.
- LCP on `/` and `/ar` no worse than today (EN 1.8 s, AR 3.0 to 3.2 s on Lighthouse mobile); CLS 0.
- Canvas, if any: DPR capped at 1.5, `fpsGovernor` drops it first (the existing smoke already does).

**Tests**

- Extend `grammar.test.js`: scrubbed keyframes use `linear`; no blur on text outside a scrub; new keyframes referenced; RTL origins mirrored; every new rule inside `no-preference`.
- Playwright: each beat at 0 / 50 / 100 % at 375 and 1280, EN and AR, with reduced motion (static layout, all text visible), Calm (no pin), and without `animation-timeline` (fallback on).
- Bench: an e2e asserts figures update in the same frame as the input and the bar never animates `width`.
- Lab measurements: Chrome trace at 4× CPU for each beat (frame time, long tasks); `MOTION_MEASURE=1` like the M3 and M6 runs.
- Real devices (owner): one mid-range Android and an iPhone, scroll each beat both ways.
- Lighthouse mobile on `/` and `/ar` before and after; axe on the landing with each beat at mid-scroll.

## 9. Phased rollout

| Phase | What | Effort | Files |
|---|---|---|---|
| P0 | Tokens: `--mo-ease-scrub`, `--mo-drift`, `--mo-dry`, `--mo-blur`, ranges, `parallax`, `pinMax`; tests | S | `src/motion/config.js`, `tailwind.config.js`, `src/motion/grammar.test.js`, `docs/redesign/motion/GRAMMAR.md` |
| P1 | A1 ratio fills (and `.fill-anim` off `width`/`height` for its other uses) | S | `src/components/Bottle.jsx`, `src/index.css`, `e2e/bench-motion.spec.js` |
| P2 | L4 Ninety days on the landing, behind a flag | M | new `src/site/compounding/NinetyDays.jsx` + `ninety.css`, `Compounding.jsx`, `src/i18n/*` (EN + AR), `e2e/` |
| P3 | L1 Origin, the kyphi band moves up; L6 header | M | new `src/site/compounding/Origin.jsx` + `origin.css`, `Compounding.jsx`, `Home.jsx`, `SiteChrome.jsx`, i18n |
| P4 | A3 accords gathering | M | `src/components/nose/Nose.jsx`, `src/index.css`, i18n |
| P5 | L7 invitation labels | S | `src/site/PlanCards.jsx`, `Pricing.jsx`, `Home.jsx` |
| P6 | Small in-app set: A5, A6, A7, A8, A9 | M | `atlas/Pyramid.jsx`, `kx/SaveState.jsx`, `EmptyState.jsx`, `journal/TodayStrip.jsx`, `BenchMode.jsx` |
| P7 | Proof: traces, Lighthouse, device check, film | S | `docs/redesign/motion/`, `scripts/motion-proof/` |

Each phase is its own branch and preview, one concern per commit, flagged where it touches the landing.

## 10. The prototypes

Branch `motion-lab`, route `/lab/motion` (dev only: `import.meta.env.DEV` in `src/Root.jsx`, so it is not in a production build). Files: `src/lab/MotionLab.jsx`, `src/lab/lab.css`. No production screen changed.

```bash
git checkout motion-lab
```

```bash
npm install
```

```bash
npx vite
```

Then open `http://localhost:5173/lab/motion`. The bar at the top has a **Reduced motion** switch (starts at the OS setting) and an **Arabic (right to left)** switch. Scroll slowly through 1 and 2, and back up; click and type in 3.

| Demo | What to look at |
|---|---|
| 1 Origin | The heading dissolving into the smoke and the second line rising; reversal on scroll up; reduced motion stacks both lines over the poster |
| 2 Ninety days | Ticks at the real days (Week 1 and 2 crowd the start on purpose); one note at a time; the rail fills from the right in Arabic |
| 3 Ratio fills | Figures change at once; the bar and meniscus travel; type fast in the size box to see it retarget; the line under it reports input-to-paint in ms |

Screens and two short films: `docs/redesign/motion-lab/screens/` (`375-*` and `1280-*`; `full`, `rtl` and `reduce` modes; `motion-lab-375.webm`, `motion-lab-1280.webm`).

Known limits of the prototypes (throwaway on purpose): strings are inline, not i18n, and the Arabic is a draft; in the no-scroll-timeline fallback, demo 2 shows all five notes at once; the lab's sticky header covers the top of the pinned stages at 375 px; checked in headless Chromium only, not Firefox, Safari or a real phone.

## 10b. Built (2026-12-05, owner: "Go, build the top 5 in your order")

On `motion-lab`, into the real screens. No migration, no new flag: the two beats ride the `compounding` flag (on in production), the rest has no flag. Not merged or deployed.

| Concept | Where | How | Static under reduced motion, Calm, Off |
|---|---|---|---|
| L4 Ninety days | `src/site/compounding/Beats.jsx` (`NinetyDays`), `beats.css`; after the weighing | Own view timeline (300svh pin): rail 5 to 95 %, ticks at the Journal's real milestones (`MILESTONES`), one note per mark (in late, out early), bottle deepens and its haze clears; `--pp` fallback moves bottle and rail, notes stay listed | Bottle at day 90, all five notes |
| L1 Origin | `Beats.jsx` (`Origin`), `beats.css`; after the reading | 240svh pin over the incense film (smoke field without imagery): "Kyphi." eaten from below with a blur, the name's story rises out; carries the kyphi band's text and Listen button, so `Home.jsx` drops the band while the scene is on; dark palette with imagery | Both blocks over the still film |
| A1 Bench ratio fills | `src/components/Bottle.jsx` `RatioBar` | Oil by `scaleX` from the start edge (mirrored), a 1 px meniscus by translate; was a width transition | Instant (the old `.fill-anim` rule) |
| A3 Nose accords gathering | `src/components/nose/Nose.jsx`, `index.css` `.kx-gather`; `accordsIn()` in `src/lib/fragranceStyle.js` (tested) | The catalog accords an English question names rise one by one under the thinking dots in their muted colours, then breathe; `aria-hidden`, the live region unchanged | Words whole and still |
| L7 Invitation | `src/site/PlanCards.jsx`, `index.css` `.kx-write` | Each plan card's rule draws (`kv-grow`); the Free card writes "Your first batch will be No. 001." from the reading edge, `view(block 0px)`, cover 0 to 25 % | Whole |

Changed from the plan: the "1 : x" figure does not settle (it is a calculator figure: the owner's "figures never animate" rule); L7 is on the Pricing page only (the home pricing band has no plan cards); L6 (header) not built. Fixed on the way: html's `scroll-padding-bottom` (160 px on phones) shortened every view timeline, so the pinned weighing's last beat barely showed; `.wg`, `.og` and `.nd` now set `view-timeline-inset: 0`. Tests: `e2e/beats.spec.js` (phone and desktop), `fragranceStyle.test.js`, the grammar test covers `beats.css`. Screens: `docs/redesign/motion-lab/built/`.

Not checked: Firefox and Safari (the `--pp` fallback path was not exercised in a real browser), a mid-range Android, the Lenis feel with two more pins, Lighthouse on the longer home page.

## 10c. The resting flacon (2026-12-05, owner: "Go with A plus C plus D, build it")

The Ninety days bottle is now a drawn glass flacon (`RestingFlacon` in `src/site/compounding/Beats.jsx`) with three motions, all showing time and care, never chemistry:

- A, the sundial: over the pin the light crosses the glass nine times; the shadow swings and a glint passes.
- C, the smell test: at each milestone the cap lifts and a wisp rises, then the cap closes.
- D, the label: a line is written on the paper label at each milestone; the last one ends "Ready."

Dropped: the colour deepening and the haze. At rest the bottle shows the afternoon light, the cap closed and the label full.

## 10d. Dropped landing beats (2026-12-15, owner: "do it")

L6, L2 and L9 are dropped. The web-enhancements round rebuilt the home page after this brainstorm: the public header scrolls with the page (not sticky), and the sandstone and atomiser films are no longer on any page. The home room tiles got a hover and focus response instead (photo in by 3 %, a rule drawn under the name; `src/motion/motion.css`, Full only).

## 11. For the owner

- Which of the top 5 to build first (the recommendation is the order above).
- Whether time comes before the rooms on the landing (section 6).
- Whether the liquid deepening in Ninety days reads as a metaphor or a claim.
- The pour and raw-ingredients push-in films, if they exist: they are not in the repo.
