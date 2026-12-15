# Kyphira home redesign: one batch, start to shelf

Brief v1, 2026-12-15. Concept for review. Nothing is built.
Mock-up (hero and the ninety-day band, EN and AR, clickable): https://claude.ai/artifact/KD9xDcwJ6DBqsNxqkim7U4

## The job of the page

A first-time visitor should understand three things on the first screen: what Kyphira does (the grams for a bottle of fragrance), who it is for (people who dilute concentrate in perfumer's alcohol), and that the Bench is free. Then they open the Bench. Everything else on the page supports that action or answers a doubt about it.

## What the current home gets wrong

1. **The hero describes the steps, not the result.** "Weigh it. Pour it. Rest it." The meta title already says the result: "Grams, not guesses."
2. **It is long and pinned.** With the scroll scene on, Origin pins for 240svh and Ninety days for 300svh, on top of the stages. A visitor on a phone scrolls a long way before the page says what the product does.
3. **Seven rooms in one grid read as a feature list.** The new visitor needs one room, the Bench.
4. **The product barely shows.** Apart from LiveBench, the pictures are kitchen photos. The best visuals Kyphira has are its own screens: the flacon, the scale, the 90-day track, the curve.
5. **Proof is thin and must stay honest.** No testimonials exist and none will be written. The real proof is the handbook's numbers, the evidence labels and the Arabic edition.

## Direction

An editorial ledger with the product as the hero. The page reads like one entry in a printed record book, and every picture on it is the real app. Quiet, precise, bilingual. One choreographed moment per page; everything else is still and quick to scan.

Kept from the brand (Kyphira design system, unchanged): enamel ground, cobalt, tomato for the one primary action, mustard on cobalt, ready green only for "ready"; Bricolage Grotesque for display and text, Courier Prime for every number, Lalezar and Almarai for Arabic; pill buttons and chips, square recipe cards.

References to study, not copy: Linear (product as hero), Stripe Press (editorial type), Teenage Engineering (the product as an object), Aesop (restraint).

## The page, top to bottom

| # | Section | What it does | Built from |
|---|---|---|---|
| 1 | Header | Logo, The Library, The Bench, The Journal, All seven rooms, language, Sign in. | Current public header |
| 2 | Hero | H1 "Grams, not guesses." Lead, Open the Bench, "Free to start.", Visit the Library. Beside it a working batch card: bottle 10/30/50/100 mL, the four handbook strengths, the grams, numbered No. 001, "Open these weights on the Bench". | LiveBench, `site.home.*` |
| 3 | Trust strip | The four existing lines. | `TrustStrip` |
| 4 | One batch, ninety days | A cobalt band. One batch card stays on screen; scrolling moves it through Day 1, Week 1, Week 2, Month 1, Month 3. Each mark shows its note, the track fills, an example curve draws, and at Month 3 the state turns Ready and the peak is ringed. Ends on the existing "filed into the Journal" signature. Phones: a plain list, nothing pinned. Replaces Weigh, Origin and Ninety days. | `MILESTONES`, `site.compounding.days.*`, `MaturationCurve` look |
| 5 | The method, set in type | The handbook's Quick Reference (30/50/100 mL by 15/20/25/30 %) as a typeset table with its evidence label. Each cell opens the Bench at that row. | The golden-test values in `src/lib/calc/calc.test.ts` |
| 6 | The rooms, as a contents page | The Bench and the Journal large under "Make it". Wardrobe, Library, Atlas, Nose and Salon in a ruled index, each with its name in both languages. Flagged rooms show only with their flag, as today. | `RoomsGrid` data |
| 7 | Built both ways | The same screen in English and Arabic, side by side, mirrored. | Real app screenshots |
| 8 | Sell what you blend | Cost card, order queue, the buyer's QR page. Describes Pro; changes nothing about what Free or Pro includes. | Existing Pro features |
| 9 | Plans | "The bench is free. The full journal is Pro." and the two plan cards. | `COMPARE_ROWS`, Pricing |
| 10 | Questions, then close | The current FAQ, then "Your next bottle, by the gram." with Open the Bench. | `site.home.faq`, `closing` |

The kyphi name story moves from a pinned scene to a short band above the footer.

## Motion

- One signature moment: section 4. Everything else is still.
- Only transform and opacity move. Track fill and curve use the existing tokens (600 ms ease-out).
- Calm, Off and reduced motion get the static timeline with every mark visible.
- Section 4 must not hijack scrolling: native scroll, keyboard reaches every mark, and each mark's text is in the page.

## Performance targets

LCP 2.5 s or less on mobile, CLS 0, INP 200 ms or less. The hero becomes type plus one card, so it should load faster than the photo hero. The long pins go, so the page is shorter. Measure before and after with the Phase 7 method (mobile Lighthouse, production flags, three runs).

## New copy (drafts)

| Where | English | Arabic |
|---|---|---|
| H1 | Grams, not guesses. (already the meta title) | بالجرام، مش بالتخمين. (already the meta title) |
| Section 4 title | One batch, ninety days. | خلطة واحدة، 90 يوم. |
| Card in section 4 | First batch, No. 001 | الدفعة الأولى، رقم 001 |
| State pill | Resting / Ready | بترتاح / جاهزة |
| Curve caption | Example ratings, 1 to 5. Your own notes draw your curve. | تقييمات للتوضيح، من 1 لـ 5. ملاحظاتك انت هي اللي بترسم المنحنى بتاعك. |
| Buttons (mock-up only) | Previous mark / Next mark / Start again | المرحلة اللي فاتت / المرحلة الجاية / من الأول |
| Hero card stamp | No. 001 | رقم 001 |
| Total row | Total on the scale | الإجمالي على الميزان |

Everything else in the mock-up is existing copy from `src/i18n/messages/`.

## Decisions for the owner

1. Promote "Grams, not guesses." to the H1?
2. The kyphi chant plays by default today. Keep it, or make it opt-in? (Autoplaying sound costs points with award juries and some visitors.)
3. The 3D pour (`hero3d`, off in production): drop it, or keep it as an option?
4. The Origin scene becomes a short band near the footer: agreed?
5. Section 8 (sellers) on the home page, or only on Pricing?

## What it is not

- No change to plans, prices, Free vs Pro, the calculator or any data.
- No invented numbers, results or testimonials. The curve's ratings are labelled as an example.
- Handbook content stays as written; the Quick Reference is shown, not reworded.

## If approved: build plan

Behind a new flag (`home2`), so production keeps today's home until you switch it.

1. Hero and trust strip (LiveBench promoted, new H1).
2. Section 4 (one scroll-driven scene, static fallback, e2e for EN/AR, phone/desktop, axe, reduced motion).
3. Quick Reference table and the rooms index.
4. Built both ways, sellers, plans, FAQ and close.
5. Lighthouse before and after, screenshots, and the switch on your go-ahead.
