# Kyphira: easy pricing and ethanol types (plan, v1)

2026-12-15. Status: plan, waiting for the owner's approval. Nothing built.

## Owner's answers (2026-12-15)

- Ethanol drop-down: **your own named list** (e.g. "Supplier A 96%"), each type with its own price. The density stays 0.81 g/mL unless measured. No new handbook numbers.
- Prices saved **on the account**, so they follow you to another device (one migration).
- Scope: **all four** (a price when you record Bought in Inventory, fixing prices in the Journal, one-tap prices on the Bench, a cost for each supply).
- Plan: **keep today's split.** Free keeps the oil price under "Add details" and gets the ethanol type and its price beside it. The cost card, Inventory and Supplies stay Pro.

## What is there now (read from the code)

| Place | Price today | Problem |
|---|---|---|
| Bench, oil | `price_per_gram`, remembered per oil in `fragrance_notes` | You type it by hand. Nothing ties it to what you paid |
| Bench, ethanol | `ethanolPricePerL`, kept only in the tab's draft | Lost every session. No type: always "96%", 0.81 |
| Bench, packaging | Cost card "Bottle & packaging", per bottle | Typed each time |
| Journal | Shows cost per bottle and break-even when prices were logged | Can't add or fix prices after logging (BatchEdit has overhead and wastage only) |
| Inventory / Supplies | Stock only (`inventory_movements`, `supply_movements`) | No price anywhere |

## The idea in one line

**Type a price once, at the moment you buy.** The Bench then fills it in by itself, and the Journal can show the cost.

## What gets built

### 1. Ethanol types (Bench, Free and Pro)

- A **"Ethanol"** select beside the ethanol price: your types, then "Add a type…" (a name field, 1–60 characters).
- Choosing a type fills its saved price. If the type has no price yet, the first price you type is **saved to that type automatically** (on blur, with the existing `kx/SaveState`: "Saved for Supplier A 96%"). Changing it later saves again. The Bench never asks you to save a price.
- The last type you used opens by default next time.
- A new account starts with one type, "Ethanol 96%", and no price. The math still uses 0.81, or a measured density if you have one.
- Where it sits: Free, under "Add details" next to the oil price; Pro, in the cost card's ethanol row (the same field, not a second one).
- Each batch records which type was used (`batches.ethanol_type`, the name as it was at the time), for everyone. The ethanol price stays stored on the batch for Pro only, as `/api` does today (`sellerCosts`).

### 2. Price when you buy (Inventory, Pro)

- In the "Bought" row, a new optional **"Paid"** field (the total for that amount, e.g. 500 g for 1,200).
- Record → the oil's price per gram (paid ÷ grams) is written to `fragrance_notes.price_per_gram`, the same place the Bench already reads. Next time you open the Bench, it is already filled.
- Each oil shows "Last paid: 2.40 per g, 12 Dec". History lists the price next to each Bought movement.
- Rule: the **last price paid** wins (not a weighted average). It's simple, it's what a seller quotes from, and the history keeps the older prices.

### 3. Supplies cost (Inventory → Supplies, Pro)

- The same optional "Paid" on Bought gives a cost each (paid ÷ pieces). It can also be typed directly in a "Cost each" field.
- A tick, **"Goes in every bottle"**, on a supply (bottle, cap, box). The cost card's "Bottle & packaging" fills with the sum of those supplies, with a line: "From your supplies: Bottle 30 mL 12 + Cap 3". You can still type over it for one batch.

### 4. One-tap prices on the Bench

- Oil, ethanol and packaging prices fill themselves from what is saved, with a small line under each: "Last paid 2.40/g · change" (written as a sentence in the real copy, no middle dot).
- A changed oil price saves back to that oil (it already does through `fragrance_notes`). A changed ethanol price saves back to that type.

### 5. Fix prices in the Journal

- BatchEdit (the Journal record's Edit and Batch history) gets: oil price per g (Free and Pro, as on the Bench), ethanol type, and, for Pro, ethanol price per L and bottle & packaging.
- A logged Pro batch with no prices shows "Add prices to see the cost per bottle", which opens Edit at the price fields.
- Editing a batch's price changes only that batch, never the saved prices.

## Data (one migration, 0051)

- `ethanol_types`: `id`, `user_id` (references `auth.users` on delete cascade), `name` (1–60, unique per user), `price_per_l` (null or 0–1,000,000), `last_used_at`, timestamps. Owner-only RLS, written straight from the browser like `recipes`. A trigger caps it at 50 per user (abuse guard, not a plan limit). Added to `EXPORT_TABLES` and `rls_isolation.sql`.
- `batches.ethanol_type` text (optional, 1–60), written only through `/api`.
- `inventory_movements.price_paid` and `supply_movements.price_paid` numeric (optional, ≥ 0). `move_stock()` and `move_supply()` take an optional price. They are replaced with the same idempotent behaviour, still service role only.
- `supplies.unit_cost` (optional, ≥ 0) and `supplies.per_bottle` boolean (default false).
- Additive only: no data rewritten, no backfill. A `.down.sql` like every recent migration. Staging first, then production.

Prices are plain numbers in the user's currency, as the oil price is today (no currency per price). `shortcut:` someone who buys in two currencies would need a currency per price. Add it if a user asks.

## Pure functions and tests

- `unitPrice(paid, amount)` and `perBottlePack(supplies)` in `src/lib/calc/cost.ts`, unit-tested (blank, zero, rounding).
- API: `api/_lib/__tests__/inventory.test.ts` (paid → per gram written, refusals), `supplies.test.ts`, `batches.test.ts` (`ethanol_type`, the price edit fields, Pro gate unchanged).
- SQL: `supabase/tests/ethanol_types.sql` on staging (RLS, cap, cascade), plus the new columns' checks.
- e2e `e2e/easy-pricing.spec.js`: add a type, its price saved after the first entry and filled on reload; Bought with Paid fills the Bench; supplies fill packaging; Journal edit shows the cost; EN/AR, phone/desktop, axe.
- New EN + AR strings ship together. The Arabic ones are drafts for your review.

## Build order (one commit per step, branch `claude/practical-feynman-v83ilb`)

1. Pure functions + tests.
2. Migration 0051, run on staging with its SQL tests.
3. API: ethanol type on the batch, paid on Bought (oils and supplies), price fields in `editRow`.
4. Bench: ethanol select, automatic save, "Last paid" lines, packaging from supplies.
5. Inventory and Supplies: the Paid field, Last paid, Cost each, "Goes in every bottle".
6. Journal: price fields in BatchEdit, the "Add prices" nudge.
7. e2e + axe, then production migration and merge, as your standing access allows.

## Riskiest assumption

That people know what they paid when they record a restock. If most restocks are recorded later, or without a price, the Bench stays empty, and this only helps sellers. Mitigation: the Paid field is optional and the Bench still accepts a typed price.

## Not in this round (parked)

- A measured density per ethanol type (the Bench's ethanol density is typed but never saved today).
- A weighted-average cost across purchases.
- A currency per price.
- Deducting supplies automatically on log (already out of scope in the Supplies round).
