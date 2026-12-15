# Kyphira UI/UX and motion plan, v1

2026-12-15. Scope: the whole product (public site and the seven rooms). The look stays as it is: paper and ink, the current fonts, the logo. Claude builds each phase in the repo after you approve it.

## 1. Summary

Kyphira already has more motion than most sites in the galleries: a tested grammar (M0–M6), the home scroll scene with Origin, the weighing and Ninety days, View Transitions between rooms, the batch signature, and a Full / Calm / Off setting. What it lacks is not more effects. It lacks four things:

1. **A performance floor.** The Arabic home page got slower in the last round (median total blocking time 598 → 1,165 ms, score 85 → 75). Nothing new should land on the home page until that is fixed.
2. **Finish on the small moments in the rooms.** Seven of the nine in-app ideas from the motion brainstorm were never built (ink drying, empty bottle, meniscus in Pour along, and others). They are small, CSS only, and they are where people spend their time.
3. **Two landing beats that carry the brand.** The header that clears as the smoke leaves, and the raking light on the sandstone band. Both use films you already have.
4. **Proof.** No Firefox or Safari check of the scroll fallback, no real phone, Lighthouse not run on the longer home page, and `visual.spec.js` baselines are out of date.

The plan is six phases, about 8 to 11 working days in total. Each phase is its own branch, preview and PR.

## 2. What the reference sites teach

I could not open the galleries from this session: the network blocks awwwards.com, land-book.com, siteinspire.com, minimal.gallery, onepagelove.com and the others. The patterns below come from what I know of these galleries, not from a live browse this week. If you want a live pass, allow those hosts in the environment settings and I'll check the current featured sites before Phase 2.

| Source | What it shows well | What Kyphira takes | What Kyphira leaves |
|---|---|---|---|
| Awwwards, CSS Design Awards (animation) | Scroll stories where each section is one idea, pinned beats, kinetic type | One idea per pinned beat, at most three pinned beats on a page (the home has three) | WebGL scenes, custom cursors, scroll-jacking, preloaders |
| Minimal Gallery, One Page Love | Restraint: one motion per section, long fades, lots of space | Entrances that happen once, then the page is still | Looping decoration |
| SiteInspire, Httpster, Curated.design | Editorial type, running heads, ruled grids, image-led sections | The book frame you already have (folios, rules, drop caps): keep it, tighten spacing | Oversized type that pushes the Bench down |
| Land-book, Landing.love | Section order on product pages: promise, proof, how it works, price, FAQ | Trust strip and the free line near the first action (done in Phase 3) | Logo walls and invented numbers |
| Mobbin, Refero, Page Flows | Real app flows: onboarding, empty states, paywalls, settings | Count taps and screens on Kyphira's four main flows (Phase 4) | Copying another app's screens |
| Webflow Made in Webflow | How interactions are set up: one trigger, one target, a clear end state | Every motion has a trigger, an end state and a reduced form | Interaction stacks on every block |
| Dribbble, Behance | Mood, hover states, empty-state drawings | The empty bottle drawing (A7), hover on room tiles | Unshipped concepts that fail contrast |

The rule across all of them: **motion that answers what the user did, or tells the brand's story once.** Kyphira's own five principles already say this (MOTION-BRAINSTORM §1: smoke rises, liquid settles, time is linear; the scroll is the clock; numbers arrive at once; show off around the tool, never in front of it; the page reads in either direction). This plan keeps them.

## 3. Where things stand

**Built and on:** motion tokens and ten rules (tested); `Reveal`, `Stagger`, `TextReveal`, `Light`, `Magnetic`, `Tilt`; directional View Transitions and the shared name; sheets with exits; skeletons and FLIP lists; the batch signature and Ready day; Full / Calm / Off; Lenis on the home page; the home scene (hero, Origin, weighing, Ninety days with the resting flacon, rooms grid, handoff); brand films; the Bench's LCD roll, flacon pour and ratio bar by `scaleX`; the Nose's accords gathering; Pricing's drawn labels; the kyphi chant driving the smoke.

**Built and off (your call, kept off here):** GSAP room scenes (`roommotion`), the 3D pour (`hero3d`).

**Open:**

| # | Item | Where it comes from |
|---|---|---|
| O1 | Arabic home TBT doubled, score −10 | web-enhancements REPORT, Lighthouse table |
| O2 | Header does not respond to the hero leaving (L6) | MOTION-BRAINSTORM |
| O3 | Sandstone band is a plain film, no raking light (L2) | MOTION-BRAINSTORM |
| O4 | Atomiser film before the closing band is not tied to it (L9) | MOTION-BRAINSTORM |
| O5 | Room tiles on the home grid have no hover or focus response beyond the link | Phase 3 review |
| O6 | In-app: A2 room name carry, A4 shadow under the Wardrobe answer, A5 pyramid in CSS, A6 ink drying, A7 empty bottle, A8 one breath on Smell today, A9 meniscus in Pour along | MOTION-BRAINSTORM §7 |
| O7 | Scroll fallback not checked in Firefox or Safari; no real phone; Lighthouse not run on the longer home | CLAUDE.md, Motion top 5 |
| O8 | `visual.spec.js` baselines are macOS and out of date | UI-UX polish plan |
| O9 | Local Arabic first-visit Bench tour fails its pre-tour check (25 % read, 30 % expected) | web-enhancements REPORT |

## 4. Phases

### Phase 0: performance floor (1–1.5 days)

Before any new motion on the home page.

| Item | Files | Done when |
|---|---|---|
| Trace the Arabic home on Lighthouse mobile: what runs in the 1,165 ms (fonts, catalog, the rooms grid's photos, Lenis, the smoke canvas) | `scripts/`, `docs/redesign/` | A table of long tasks by source, three runs |
| Fix the biggest one or two causes (likely candidates: defer the smoke canvas and Lenis until after first input on phones; load the rooms grid photos only near the screen; check the Arabic font links) | `src/site/compounding/`, `src/motion/smooth.js`, `src/site/RoomsGrid.jsx`, `scripts/prerender.mjs` | `/ar` median TBT back at or under 600 ms, score at or over 85; `/` not worse; CLS 0 |
| Add a budget check: the build fails if the home's up-front JS grows | `scripts/check-bundle.mjs` | Test in CI |

### Phase 1: landing finish (1.5–2 days, behind the `motion` flag as today)

| Item | Idea | Technique | Reduced / Calm / Off |
|---|---|---|---|
| L6 Header clears | As the hero leaves, the header's ground goes from clear to paper and its hairline draws from the start edge | `scroll()` timeline on the root, `opacity` and `scaleX`, mirrored by `--mo-dir`; fallback writes `--pp` | Header solid from the start |
| L2 Raking light | A low light crosses the sandstone band as you pass it; the inscription line comes in behind it | `view()` scrub, a gradient layer by `translate`, text by `clip-path`, `linear` | Still, lit |
| L9 Mist resolves | The atomiser film sharpens as the closing line appears beside it (blur on the film only, never the text) | `view()` entrance once, `filter: blur(12px → 0)` on the video | Poster, sharp |
| Room tiles | On hover and focus: the photo moves in by 3 %, the tile's rule draws under the name. Same on keyboard focus. No tilt, no magnetic pull | CSS `transform` on the image, `scaleX` on the rule, `fast` step | No movement; focus ring only |

New tokens (from the brainstorm, added only now that something uses them): `--mo-ease-scrub: linear`, `--mo-drift: 8000ms`, `--mo-dry: 1200ms`, `--mo-blur: 10px`, range presets. In `src/motion/config.js`, `tailwind.config.js`, `grammar.test.js`, `GRAMMAR.md`.

### Phase 2: the rooms' small moments (2–3 days, no flag: inside the existing `motion` layer)

| # | Room | What happens | Technique | Reduced form |
|---|---|---|---|---|
| A9 | Pour along | The target band on the scale is a liquid line; the reading rises into it; landing in the band settles it | `transform` on the existing reading, no change to the figures or the 1 % rule | Line, no rise |
| A6 | Journal note, quick note, Salon composer | After a save, the words go from resin to ink over `dry`. Nothing moves | `color` transition | Ink at once |
| A7 | Empty Journal, Orders, Inventory, Wardrobe | An outlined flacon fills to a meniscus once, then stays still; the action under it is the next step | SVG, `scaleY` on the fill, once | Filled, still |
| A8 | Smell today | The first owed card of the day glows once (a resin halo by `opacity`), no loop | CSS keyframe, once per day (localStorage) | No glow |
| A4 | Wardrobe | A soft shadow grows under tonight's answer as it is set down | `opacity` on a shadow layer | Placed |
| A5 | Atlas fragrance page | Top, heart and base bands draw in order as the pyramid comes into view, CSS only | `view()` entrance once, `--mo-range-step` | Drawn |
| A2 | Every room | The room's name travels from the bar or tab into the room header | the existing `mo-share`, one more source/destination pair | Cut |

Rules that hold: no figure animates; nothing inside a live region moves; Calm keeps A6 and A8 (feedback) and drops A2, A5, A7; Off stills everything.

### Phase 3: interaction states pass (1 day)

A sweep, not new motion. Every interactive element in the rooms gets the same five states: hover, `:focus-visible`, active (the existing `mo-press`), disabled (one look, done in polish A), loading (`SaveState` or skeleton). Output: a list of elements missing a state, fixed in the same PR. Checked by a Playwright pass that tabs through each room and screenshots the focus ring at 375 and 1280, EN and AR.

### Phase 4: four flows, counted (2–3 days)

The Mobbin and Page Flows method applied to Kyphira's own flows. For each flow I count screens, taps, typed fields and waits on a Pixel 7 and at 1280, in EN and AR, then fix the friction I find. I'll show you the counts before changing anything that removes or moves a feature.

1. Sign-up → onboarding → first batch logged.
2. Batch logged → first note written in the Journal.
3. Order added → mix weighed → bottled → label printed.
4. Buyer scans the QR → answers → orders again.

Done when each flow has a before/after table in the report, and the e2e spec for that flow still passes.

### Phase 5: proof and handover (1–1.5 days)

| Item | Done when |
|---|---|
| Scroll fallback in Firefox (`pw.firefox.config.js`) and WebKit (`pw.webkit.config.js`) on the home scene at 0 / 50 / 100 % | Specs pass; screenshots in `docs/redesign/` |
| Lighthouse mobile on `/` and `/ar`, three runs, before and after this plan | Table in the report; no score lower than after Phase 0 |
| Regenerate `visual.spec.js` baselines on Linux so CI can run them | CI runs the visual spec |
| Look into the Arabic tour's 25 % vs 30 % failure (O9) | Fixed, or explained in the report |
| A short film of each new motion (Playwright video), EN and AR | Files in `docs/redesign/` |
| Real phones: one Android, one iPhone | Yours: a checklist of what to scroll and tap, 10 minutes |

## 5. Budget and tests (every phase)

- Animate `transform`, `opacity`, `clip-path`, `filter` on media only. No `width`, `height`, `top`, `left`.
- Every new rule inside `prefers-reduced-motion: no-preference` and respecting Calm and Off. `grammar.test.js` gets the new rules.
- Home: up-front JS no larger than after Phase 0; at most one film playing; at most three animated layers on screen.
- Bench: input to painted figure ≤ 16 ms; INP ≤ 200 ms at 4× CPU.
- CLS 0 on every page touched. axe 0 violations, EN and AR, light and dark.
- `npm run lint`, typecheck, Vitest, build, bundle check, the room's e2e specs, `a11y.spec.js`.
- New strings EN and AR together; Arabic marked draft for your review.

## 6. Not in this plan

- Palette, fonts, logo (your call: keep the look).
- GSAP room scenes, the 3D pour, Lenis in the rooms (you turned them off).
- Custom cursors, preloaders, scroll-jacking, parallax in the rooms, letter-by-letter Arabic type.
- Sound changes.
- Any Free-vs-Pro change or feature removal. Phase 4 may suggest some; I'll ask first.

## 7. Questions for you

1. Start with Phase 0 (the Arabic speed fix) before anything visible? Recommended: yes.
2. Room tiles in Phase 1: photo push-in on hover and focus, or the rule only?
3. Phase 4: all four flows, or only the first two (sign-up and first note)?
4. Do you want a live look at the galleries first? Then the environment needs those hosts allowed.
