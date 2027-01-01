# Product

<!-- impeccable:product-schema 1 -->

Product truth only, drawn from `CLAUDE.md`, `src/brand.js` and the owner's answers on 2026-12-31. Where this file and `CLAUDE.md` disagree, `CLAUDE.md` wins.

## Platform

web

## Users

- **First: DIY fragrance blenders.** They dilute ready-made fragrance oil with perfumer's alcohol to make their own bottles, usually with a phone next to the scale. The owner believes a new person arrives with oil, alcohol and a scale already in front of them (2026-12-31; not yet tested).
- **Second: small-batch sellers** who blend for a few buyers and need cost, orders and labels.
- Not for from-scratch perfumers building formulas from raw materials.

## Product Purpose

Kyphira works out what to weigh, guides the pour, and keeps a record of each batch while it rests. Success is a first batch logged within 7 days of sign-up, then a second on a later day (`scripts/funnel.sql`).

## Positioning

- Weighs in grams from the owner's own method, *The Scent Handbook, Vol. III: Formulation*. A measured density always beats an estimate.
- Follows a batch from the pour through 90 days of rest, not just the sum before it.
- Fully bilingual, English and Arabic (right to left).

## Operating Context

At a bench, with a 0.01 g scale, a bottle, a pipette, oil and 96% ethanol; hands busy or wet, phone beside the scale, sometimes offline. Ethanol is highly flammable, so the caution is part of the task.

## Capabilities and Constraints

- Rooms: Bench, Journal, Library, Wardrobe, Atlas, Nose, Salon. Also Orders, Inventory, labels.
- Free and Pro plans exist; no payment is connected. Free-versus-Pro changes and prices are the owner's decision.
- Calculator math lives in tested pure functions (`src/lib/calc/`), never in screens.
- Batches and inventory are written only through `/api`.
- Handbook content is the owner's. No invented techniques, numbers or claims. Evidence labels (Scientific, Plausible, Anecdotal, Myth) stay on every claim that has one.
- The owner's bottles, scores and collection pages are private and never published.
- Every user-facing string ships in English and Arabic together; new Arabic is a draft until the owner reviews it.

## Brand Commitments

- Name: Kyphira (kee-FEER-ah, كيفيرا). By Hisham Shiboob.
- Tagline: "Grams, not guesses." The idea behind the brand: measured by hand.
- "The Scent Handbook" names only the owner's printed books.
- Logo files in `public/brand/`, originals in `design/logo/`. Names and lines live in `src/brand.js`.

## Evidence on Hand

- The method, reference densities and Quick Reference table from Vol. III, used as test fixtures.
- The owner's own photographs in `public/media/`.
- Usage: three accounts, one of them the owner's (22 December 2026). There are no testimonials, press, customer counts or visit figures. Do not imply any.

## Product Principles

1. The weight on the scale is the truth; the screen serves it.
2. Say what is known and what is estimated.
3. Ask only for what the next step needs.
4. Never lose a batch: offline, refused or retried.
5. Safety lines stay where alcohol is handled.

## Accessibility & Inclusion

WCAG 2.2 AA, checked with axe in Playwright. Touch targets of 44 px or more, reduced motion respected, full keyboard use, right to left throughout. A real VoiceOver or TalkBack pass has not been done.
