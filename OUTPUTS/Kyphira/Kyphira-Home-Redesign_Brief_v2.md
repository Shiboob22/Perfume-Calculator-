# Kyphira home redesign: the kitchen at the hour of pouring

Brief v2, 2026-12-15. Concept for review. Nothing is built. Replaces v1's editorial-ledger direction (owner: "New direction", photo-led and cinematic).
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
| 4 | Pour it. | `kitchen-room-bench` | The alcohol target, and the line "Write down what you read, not what you aimed for." |
| 5 | Then you wait. A cobalt band, the page's one scroll moment. | `kitchen-step-rest` (the incense film in the build) | Batch No. 001 moves through Day 1, Week 1, Week 2, Month 1 and Month 3. The track fills, an example curve draws, and at Month 3 the state turns Ready with the peak ringed. Replaces Weigh, Origin and Ninety days. |
| 6 | Around the Bench: a photo strip (native horizontal scroll, snap, arrow buttons and keys) | `kitchen-room-*`, `kitchen-journal` | Bench and Journal tiles large, then Wardrobe, Library, Atlas, Nose and Salon. Each has its name in both languages. Flagged rooms show only with their flag, as today. |
| 7 | Sell what you blend (not in the mock-up) | `kitchen-print`, `kitchen-guide-label` | Cost card, a bottle label with its QR, the buyer page. Describes existing Pro features and changes nothing about Free or Pro. |
| 8 | Plans (not in the mock-up) | none | "The bench is free. The full journal is Pro." and the two plan cards (`COMPARE_ROWS`) |
| 9 | Named for kyphi (not in the mock-up) | the sandstone film | The name's story and the chant behind an opt-in Listen button. No autoplay. |
| 10 | Questions, then the close | `kitchen-window` | The current FAQ, then "Your next bottle, by the gram." with Open the Bench |

The Library rows (`GuideRows`) move into the rooms strip's Library tile and the header link. They no longer get their own section.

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

## Decisions for the owner

1. The H1: "Grams, not guesses." (the meta title), or keep "Weigh it. Pour it. Rest it." over the hero photo?
2. Should the Pour chapter keep `kitchen-room-bench`, or wait for a Flow photo of the alcohol pour itself?
3. Should the Library rows leave the home page and live only in the rooms strip and the header link?

## What it is not

- No change to plans, prices, Free vs Pro, the calculator or any data.
- No invented numbers, results or testimonials. The curve's ratings are labelled as an example, and the grams come from the handbook's densities.
- Handbook content stays as written.

## If approved: build plan

Behind a new flag (`home2`), so production keeps today's home until you switch it.

1. Hero, trust strip, Weigh and Pour, reusing `HeroPhoto`, `Photo` and `LiveBench`.
2. The ninety days: one scroll-driven scene, static fallback, e2e in EN and AR on phone and desktop, axe, reduced motion.
3. The rooms strip (from `RoomsGrid` data) and the sellers band.
4. Plans, the kyphi band with the opt-in chant, the FAQ and the close.
5. Lighthouse before and after, screenshots, and the switch on your go-ahead.
