# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**First: the home blender in the Middle East and North Africa.** They buy ready-made fragrance concentrate, dilute it with perfumer's alcohol, weigh it to the gram, rest it and wear it. They are at a kitchen table with a phone beside the scale, often with one hand busy. They read Arabic or English, and both matter equally.

**Second: the small-batch seller.** The same person, now making bottles for friends or customers. They also need cost per bottle, orders, labels and stock.

Kyphira is not for people who build perfumes from raw materials.

## Product Purpose

Kyphira tells you how many grams of concentrate and alcohol go into your bottle, walks you through the pour, and keeps the batch's record while it rests and after you wear it.

**Success now:** a new person signs up, weighs a real batch and logs it. Confirmed by the owner on 2026-12-31. The December baseline shows why: three accounts in all, only the owner's has logged a batch, and the latest stall is between onboarding and the first batch.

Coming back to write rest notes, sellers paying for Pro, and search traffic come after that.

## Positioning

One bench, start to finish: exact grams for ready-made concentrate from a printed handbook, a guided pour at the scale, then a 90-day rest journal for that same batch, equally in Arabic and English.

Confirmed by the owner on 2026-12-31. The method comes from *The Scent Handbook*, Vol. I to III, written by the owner, Hisham Shiboob.

## Operating Context

- **The Bench** is used mid-task, on a phone next to a scale. A wrong or slow reading costs real concentrate.
- **The Journal** is used in short visits over 90 days, at day 0, 7, 14, 30 and 90.
- **The public site and Library** are read before sign-in, often on a phone, and must be indexable in both languages.
- Seven rooms: the Bench, the Library, the Journal, the Wardrobe, the Atlas, the Salon and the Nose. In Arabic: الترابيزة، المكتبة، الدفتر، الدولاب، الأطلس، الصالون، الأنف.
- The home page, About, Pricing and the Library are public. The Bench, the Journal, the Wardrobe, the Atlas, the Salon and the Nose need an account.

## Capabilities and Constraints

**The method**

- Everything is worked out by weight. The handbook's starting densities are 0.95 g/mL for concentrate and 0.81 g/mL for alcohol. A measured density always wins.
- Four named strengths: 15 % EDT, 20 % EDP, 25 % EDP Intense, 30 % Extrait.
- A batch counts as fully rested at day 90. Aromatic Fougère may be ready from day 28.
- Calculator figures come from tested functions in `src/lib/calc/`. Screens display them and never do their own arithmetic.

**Plans**

- Free and Pro exist, with a 14-day Pro trial. No payment provider is connected, so nobody is charged.
- What each plan includes lives in `src/lib/plansConfig.js`. Moving a feature between plans, or changing a price, needs the owner's yes.

**Content limits**

- Handbook content belongs to the owner. Don't invent techniques, numbers or claims. Where the handbooks are silent, list the gap and ask.
- Never publish the owner's own bottles, collection, rankings or scores.
- The Shop is built but switched off. Don't present it as live.
- IFRA limits and batch photos are not built.
- The perfume catalog's data licence is unresolved, which blocks a commercial launch.

**Safety**

- Perfumer's alcohol is flammable. The warning stays wherever someone is about to pour.

## Brand Commitments

- **Name:** Kyphira (kee-FEER-ah), كيفيرا in Arabic. "The Scent Handbook" now names only the printed books and stays in citations.
- **Idea:** measured by hand, exact grams, made at the kitchen table. A kitchen print shop, not a laboratory.
- **Lines:** "Grams, not guesses." / «بالجرام، مش بالتخمين.» and "Make it. Wear it. Know it." / «اعملها. حُطّها. اعرفها.»
- **Voice:** lead with the number, talk like the kitchen, say it short and stop. Use grams, pour, strength, rest, recipe, bottle, bench, stamp, make, wear.
- **Words to avoid:** lab, formula, elixir, luxury, potion, scientist, chemistry, hack. See the open decisions for where these are still in use.
- **Arabic:** written natively, never translated word for word. Warm Egyptian on the site and in the whole app. The guides and legal pages stay in simple formal Arabic. Confirmed by the owner on 2026-12-31.
- **Identity:** the approved identity is Identity L+. Its rules are in `AGENTS.md` and its files in `brand/`. Use the logo files as they are and never redraw them.
- **Photography:** real kitchen tables, daylight, hands mid-pour, the scale in frame.

## Evidence on Hand

**Can be used**

- The handbook's method and its Quick Reference figures, cited by volume.
- Fifteen guides in English and Arabic, with an evidence label on every claim that has one.
- The kitchen pictures already on the site. They were made with Flow from written prompts, so they set a scene. Never caption them as a real session, a customer or the owner's kitchen.
- The working product itself: a real calculation, a real pour, a real batch record.

**Does not exist, so must not be implied**

- Testimonials, reviews, press, customer logos or user counts.
- Photographs of a real Kyphira pour or batch.
- Usage or outcome results. Three accounts is not a sample.
- Visit numbers. As of 2026-12-22, web analytics was not switched on.

## Product Principles

1. **The first real batch comes first.** When two things compete, choose the one that gets a new person from sign-up to a logged batch.
2. **The number is the product.** The grams must be right, easy to find and readable at arm's length before anything else on the screen matters.
3. **Say only what is known.** Cite the handbook, keep the evidence label, and show a gap as a gap.
4. **Two languages, one product.** Nothing is finished until it works and reads naturally in Arabic and in English.
5. **One batch, one thread.** The weighing, the rest notes and the wearing belong to the same bottle, so keep them joined up.

## Accessibility & Inclusion

- Target: WCAG 2.2 AA in both languages and both themes.
- Full right-to-left layout in Arabic, not a mirrored afterthought. Western digits in both languages.
- Usable one-handed on a phone at the bench, down to a 320 px wide screen.
- Reduced motion is honoured. No meaning is carried by colour, motion or sound alone.
- Not yet checked: a full pass with VoiceOver or TalkBack on a real phone.

## Open Decisions

These belong to the owner. Until they are settled, don't resolve them inside a design.

1. **"Formula" and "chemistry".** The brand rules avoid both words, but the app and guides still use them, "formula" most of all (saved formulas).
2. **Older Arabic in the app.** The rule is now warm Egyptian throughout the app. Many older strings are still formal and need rewriting and the owner's review.
3. **Pricing in copy.** `AGENTS.md` says not to mention pricing or payment, while a public Pricing page with prices is live. Keep prices to that page and the upgrade sheet until this is settled.
4. **Kitchen pictures.** The brand rules ask for real kitchen tables, while the pictures in use were generated with Flow. Decide whether they stay, or real photographs replace them.
5. **Before a commercial launch:** the catalog licence, a payment provider, a custom domain, the legal entity's name, and a lawyer's review of the legal pages.
