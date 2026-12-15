# Kyphira home redesign: the kitchen at the hour of pouring

Brief v2, 2026-12-15. Approved; build step 1 done behind `home2` (see the build plan). Replaces v1's editorial-ledger direction (owner: "New direction", photo-led and cinematic).
Mock-up (hero, Weigh and Pour, the ninety days, the rooms strip, the close; EN and AR, clickable): https://claude.ai/artifact/1gboMturDDzaTkWVbPo3AW

## What changes from v1, and why

The owner's three complaints about the current home and v1: too plain and text-heavy, the product hidden, feels generic. So:

- **Photos lead.** The owner's Flow kitchen photos fill each chapter edge to edge. The page reads like a photo essay of one batch being made in an Egyptian kitchen, which no other blending tool can show.
- **The product sits inside every photo.** Every chapter carries a real piece of the app over its photo: the batch card, the scale target, the ninety-day track, the rooms.
- **Fewer words.** The old hero lines "Weigh it. / Pour it. / Rest it." become the chapter titles. The H1 is the meta title, "Grams, not guesses."

Kept from v1: one scroll moment (the ninety days), no testimonials or invented numbers, the flag-gated build, the performance targets.

## The page, top to bottom

| # | Section | Photo | Product on it |
|---|---|---|---|
| 1 | Hero, full bleed. H1 "Grams, not guesses.", lead, Open the Bench, "Free to start.", Visit the Library. | `kitchen-pour` | The live batch card (LiveBench): four bottle sizes, four handbook strengths, the grams, No. 001 |
| 2 | Trust strip on a dark band | none | The four existing lines |
| 3 | Weigh it. | `kitchen-step-weigh` | The oil target in Courier, from the hero card's choice |
| 4 | Pour it. | New Flow photo (prompt below); `kitchen-room-bench` until then | The alcohol target, and the line "Write down what you read, not what you aimed for." |
| 5 | Then you wait. A cobalt band, the page's one scroll moment. | `kitchen-step-rest` (the incense film in the build) | Batch No. 001 moves through Day 1, Week 1, Week 2, Month 1 and Month 3. The track fills, an example curve draws, and at Month 3 the state turns Ready with the peak ringed. Replaces Weigh, Origin and Ninety days. |
| 6 | Around the Bench: a photo strip (native horizontal scroll, snap, arrow buttons and keys) | `kitchen-room-*`, `kitchen-journal` | Bench and Journal tiles large, then Wardrobe, Library, Atlas, Nose and Salon. Each has its name in both languages. Flagged rooms show only with their flag, as today. |
| 7 | Sell what you blend (not in the mock-up) | `kitchen-print`, `kitchen-guide-label` | Cost card, a bottle label with its QR, the buyer page. Describes existing Pro features and changes nothing about Free or Pro. |
| 8 | Plans (not in the mock-up) | none | "The bench is free. The full journal is Pro." and the two plan cards (`COMPARE_ROWS`) |
| 9 | Named for kyphi (not in the mock-up) | the sandstone film | The name's story and the chant behind an opt-in Listen button. No autoplay. |
| 10 | Questions, then the close | `kitchen-window` | The current FAQ, then "Your next bottle, by the gram." with Open the Bench |

The Library rows (`GuideRows`) stay as a short section after the rooms strip (decision 3).

## Owner's answers (2026-12-15)

1. Direction: photo-led, cinematic.
2. The chant becomes opt-in: a Listen button, no autoplay.
3. Scenes as in v1: the one ninety-day moment replaces Weigh, Origin and Ninety days, and Origin becomes the kyphi band near the footer. The 3D pour stays off the new home. The current home's code stays as it is.
4. The sellers band goes on the home page.

## Motion

- One moment: section 5, driven by native scroll in the build. The mock-up uses buttons. Nothing is pinned on phones: there it is a plain list with every mark visible.
- Only transform and opacity move. The track fill and the curve use the existing 600 ms ease-out.
- Photos never move, so there is no parallax: it janks phones and is the first thing reduced motion takes away.
- Calm, Off and reduced motion get the static timeline.

## Performance (the main risk)

A full-bleed photo hero slowed the Arabic home before (LCP 3.0–3.2 s, 2026-11-24). The plan:

- The hero photo uses the existing preloaded AVIF set (480/960/1344/1920) with `fetchpriority=high`, and every other photo is lazy.
- No film above the fold. The films mount only near the screen, as `Film` does today.
- Arabic fonts stay `font-display: optional`.
- Targets: LCP 2.5 s or less on mobile in both languages, CLS 0, INP 200 ms or less. Measure before and after with the Phase 7 method (mobile Lighthouse, production flags, three runs). If Arabic misses the target, the phone hero falls back to the 16:9 photo above the text instead of behind it.

## New copy (drafts)

| Where | English | Arabic |
|---|---|---|
| Weigh it. (text) | Tare the flacon. Pour fragrance oil until the scale reads the target. | صفّر الميزان والزجاجة عليه. صبّ زيت العطر لحد ما الميزان يوصل للرقم. |
| Pour it. (text) | Tare again. Add perfumer's alcohol. Write down what you read, not what you aimed for. (existing `hero3d.alcText`, shortened) | صفّر تاني. ضيف كحول العطور. اكتب الرقم اللي قريته، مش اللي كنت عايزه. |
| Targets | Oil on the scale / Alcohol on the scale | الزيت على الميزان / الكحول على الميزان |
| Card | Your batch / Total on the scale | خلطتك / الإجمالي على الميزان |
| Ninety-day card | First batch, No. 001; Resting / Ready | الدفعة الأولى، رقم 001؛ بترتاح / جاهزة |
| Curve caption | Example ratings, 1 to 5. Your own notes draw your curve. | تقييمات للتوضيح، من 1 لـ 5. ملاحظاتك انت هي اللي بترسم المنحنى بتاعك. |
| Strip kicker | Seven rooms | سبع غرف |

Everything else is existing copy from `src/i18n/messages/`: `site.home.*`, `site.compounding.days.*` and `site.compounding.rooms.*`.

## Decisions for the owner (answered 2026-12-15)

1. H1: **"Grams, not guesses."**
2. Pour photo: **wait for a new Flow photo** of the alcohol pour (prompt below). Until it arrives the Pour chapter shows `kitchen-room-bench`, marked as a placeholder in the code.
3. Library rows (owner: "you choose"): **they stay on the home page**, as a short section after the rooms strip. The guides are the indexable pillar, and the home page's links to them are the strongest internal links they have. Removing them would cost search traffic for little gain.

### Flow prompt: the alcohol pour

Same set, light and props as the other Flow photos. 16:9, 2000×1125 or larger.

> Photorealistic documentary photo, 16:9, eye level, 35 mm lens, shallow depth of field. A worn white marble kitchen counter in an old Cairo apartment, warm late-afternoon sunlight raking in from a window on the left, long soft shadows. Faded cobalt-blue square ceramic tiles on the wall behind, slightly out of focus. On a small black digital kitchen scale stands a clear glass perfume flacon with a little golden-amber fragrance oil in the bottom. A man's hand, his off-white linen sleeve rolled to the forearm, pours a thin clear stream of perfumer's alcohol from a plain clear glass bottle into the flacon; the stream catches the light and the oil swirls where it lands. Beside the scale: a folded indigo linen cloth and a red enamel mug; wooden spoons in a terracotta jar at the back right. The flacon and the hand sit in the upper middle of the frame; the bottom third, left and right, is calm marble in soft shadow. Natural colour. No text, no labels, no logos, no readable numbers on the scale's display, no faces.

The calm bottom third is where the chapter's title (start side) and the scale target (end side) sit, in both English and Arabic. Drop the file in `~/Downloads` and I'll encode it like the others (AVIF at 480/960/1344/1920 plus a JPEG fallback).

## What it is not

- No change to plans, prices, Free vs Pro, the calculator or any data.
- No invented numbers, results or testimonials. The curve's ratings are labelled as an example, and the grams come from the handbook's densities.
- Handbook content stays as written.

## If approved: build plan

Behind a new flag (`home2`), so production keeps today's home until you switch it.

1. **Done 2026-12-15.** Hero, trust strip, Weigh and Pour (`src/site/home2/Home2.jsx`, reusing `Photo` and `LiveBench`). The later sections are the current home's until steps 2–4. e2e `e2e/home2.spec.js`.
2. **Done 2026-12-15.** The ninety days (`src/site/home2/DaysBand.jsx`): every mark's text in a list. From 1024 px with full motion, a sticky card follows the mark in the middle of the screen; elsewhere it rests at Month 3, Ready, with the peak ringed. No pin, native scroll. The Pour chapter now shows the owner's Flow photo `kitchen-step-alcohol`.
3. **Done 2026-12-15.** The rooms strip (`RoomsGrid strip`: one row of photo tiles, native sideways scroll with snap, Previous/More buttons, `#rooms` kept for the header link) and the sellers band (`kitchen-print`, three lines on existing Pro features, a link to Pricing). The Library rows sit between them.
4. **Done 2026-12-15.** Plans (the Pricing page's `PlanCards`), the kyphi band over `kitchen-about` (the sandstone film is not used: one photo per band, no film to load) with the chant opt-in (`Ambient autoplay={false}`: nothing plays until Listen; the current home keeps autoplay), the FAQ, and a photo close over `kitchen-window` with Open the Bench.
5. **Measured 2026-12-15; switched on in production the same day (owner: "push to main and switch the new home page on").** Results below. Screenshots (EN/AR, phone and desktop, full page and first screen) are in `OUTPUTS/Kyphira/Kyphira-Home-v2-Screens/` (local only). Two fixes came out of this step:
   - Arabic pages now preload their body font, Almarai Regular (49 KB), next to Lalezar. Before, it swapped in late and the hero's lead rewrapped (CLS 0.015).
   - The home page shows the plan cards without the 14-row comparison table. Pricing keeps the table.
   - The photo scrim is a little darker in the middle, so the small kickers read over bright parts of the photos.

### Lighthouse, mobile (2026-12-15)

Lighthouse 13.8.0, mobile preset, simulated throttling, local headless Chromium. Runs were interleaved before/after. Both builds used the eight production flags; "after" adds `home2`. Medians, with the score range in brackets.

| Page | Score before | Score after | LCP before → after | TBT before → after | CLS before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| English `/` | 100 (100–100) | 100 (94–100) | 0.91 → 1.51 s | 52 → 50 ms | 0 → 0 |
| Arabic `/ar` | 98 (97–100) | 100 (92–100) | 0.91 → 1.51 s | 145 → 66 ms | 0 → 0.001 |

- **LCP:** the new page's LCP element is the hero photo (`kitchen-pour-960.avif`). It is preloaded, high priority and eager, and loads in about 30 ms on the local server. The 1.51 s median is under the 2.5 s target.
- **Outliers:** one run in three simulated 3.0–3.4 s with the same observed timings, which is simulation noise. The current home's LCP is text, hence its 0.91 s.
- **Arabic after:** these are the three runs after the font preload. Before the preload, CLS was 0.015 and the score was the same. What remains (0.0008) is the Arabic H1 settling.
- **Accessibility and SEO:** 100 everywhere.
- **Best Practices:** 96 on the new page. That is only the sandbox: `PlanCards` asks Supabase for the live plans, and the placeholder URL fails here. In production the same request is the one the Pricing page already makes.
