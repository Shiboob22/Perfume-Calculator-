# Build prompt: easy pricing and ethanol types

Paste everything below the line into a new Claude Code session on the repo `Shiboob22/Perfume-Calculator-`.

---

You are building **easy pricing and ethanol types** in Kyphira (repo `Shiboob22/Perfume-Calculator-`, a Vite + React + Supabase app on Vercel). The owner approved the plan on 2026-12-15. Read these two files first and follow them exactly:

1. `CLAUDE.md`: the owner's rules, engineering notes and standing access. It overrides your defaults.
2. `OUTPUTS/Kyphira/Kyphira-Easy-Pricing_Brief_v1.md`: the approved plan. This prompt restates it with the code locations. If the two disagree, the brief wins. Ask the owner (AskUserQuestion) before changing anything it decides.

Work on branch `claude/practical-feynman-v83ilb` (draft PR Shiboob22/Perfume-Calculator-#71 already exists for it). Merge `origin/main` into the branch first if it is behind. Make small commits, one concern each. After each step, write a 2–3 line summary of what you did and what comes next.

## The idea

**Type a price once, at the moment you buy.** The Bench then fills it in, and the Journal can show the cost.

## The owner's decisions (do not reopen)

- **Ethanol drop-down:** the user's own named list (e.g. "Supplier A 96%"), each type with its own price per litre. **The density stays 0.81 g/mL** (`ETHANOL_DENSITY_DEFAULT` in `src/lib/tiers.js`) unless the user measures it. Never add densities or handbook numbers that aren't already in the code.
- **Saved on the account** (one migration), not on the device.
- **Scope: all four:**
  - a "Paid" price on Bought in Inventory,
  - price fields in the Journal's edit,
  - prices filled in on the Bench,
  - a cost for each supply.
- **Plan split unchanged:**
  - Free keeps its oil price under "Add details" and gets the ethanol type and its price beside it.
  - The cost card, Inventory and Supplies stay Pro.
  - The ethanol price is stored **on the batch** only for Pro, as `/api` already does: `sellerCosts()` in `api/batches.ts` stores seller costs only with `calculator.advanced`.
  - Free's ethanol price is still saved **on the type**.
  - Do not change any other Free-vs-Pro gate.
- **The last price paid wins**, not a weighted average. The history keeps the older prices.
- Prices are plain numbers in the user's currency, as the oil price is today. Add no currency per price. Put a `shortcut:` comment where it matters.

## What is there now (verified 2026-12-15)

- **Bench** (`src/components/FragranceBlendCalculator.jsx`):
  - The oil price per gram is loaded for each oil from `fragrance_notes.price_per_gram` (around line 419, `setPricePerGram(noteRow?.price_per_gram ?? "")`). It is written from the browser through `src/lib/fragranceApi.js`.
  - The ethanol price is `ethanolPricePerL` (around line 301). It lives only in the tab draft, so it is lost every session.
  - The UI always says 96% ethanol (`calc.ethanol96`).
  - Seller fields go to the batch only when `sellerOn`.
- **Cost card** (`src/components/calc/CostCard.jsx`, Pro): its fields are oil `/g`, ethanol `/L` (`ethPrice`/`onEthPrice`), packaging per bottle (`pack`), overhead and wastage. Math in `costFor()` in `src/lib/calc/cost.ts`.
- **Journal:**
  - `src/components/journal/BatchRecord.jsx` shows cost per bottle and break-even through `batchEconomics(b)`.
  - `src/components/BatchEdit.jsx` `FIELDS` edits name, date, lot, blended_by, oil_type, actual grams, yield, overhead and wastage. It has no price fields.
  - The server-side edit allowlist is `editRow()` in `api/batches.ts`. Insert validation is `batchRow()`; `price_per_gram` is already optional there.
- **Inventory** (`src/components/Inventory.jsx`) and **Supplies** (`src/components/inventory/Supplies.jsx`): stock only.
  - Stock changes go through `move_stock(user, oil, kind, grams, batch, id)` (migration 0044) and `move_supply(user, supply, kind, amount, id)` (0049). Both are service role only and idempotent on the movement id.
  - The APIs are `api/inventory.ts` and `api/_lib/supplies.ts`.
- **Migrations:** the latest is `0050_checkin_sensory.sql`. Each has a `.down.sql`.

## Build order

### 1. Pure functions (`src/lib/calc/cost.ts`, 100% covered as CI enforces)
- Add `unitPrice(paid, amount)`: null for a blank amount, a zero amount or a non-number. Round only for display.
- Add `perBottlePack(supplies)`: the sum of `unit_cost` over supplies marked `per_bottle`. Null when none of them has a cost.
- Write tests: blank, zero, negative, rounding, mixed nulls.
- Keep all arithmetic here. No math inside components.

### 2. Migration `0051_easy_pricing.sql` (+ `.down.sql`), additive only
- **`ethanol_types` table:**
  - Columns: `id uuid pk`, `user_id uuid references auth.users on delete cascade`, `name` (1–60, unique per user, trimmed), `price_per_l numeric` (null or 0–1,000,000), `last_used_at timestamptz`, `created_at`, `updated_at`.
  - Owner-only RLS for select, insert, update and delete. It is written straight from the browser, like `recipes`.
  - A trigger caps it at 50 rows per user (errcode 54000, an abuse guard, not a plan limit) and keeps the owner and created date fixed on update.
- **`batches.ethanol_type text`:** optional, 1–60, written only through `/api`.
- **`inventory_movements.price_paid` and `supply_movements.price_paid`:** numeric, optional, 0–10,000,000.
  - Replace `move_stock` and `move_supply` with versions that take an optional `p_price numeric default null` and store it.
  - Drop the old signatures so no overload is left. Keep them service role only (`revoke` from public/anon/authenticated, `grant` to service_role).
  - Keep the idempotency on the movement id and the "never below 0" rule.
- **`supplies.unit_cost numeric`:** optional, ≥ 0.
- **`supplies.per_bottle boolean`:** not null, default false.
- No backfill and no rewrite of existing rows.
- SQL tests in `supabase/tests/ethanol_types.sql`: RLS isolation between two users, the cap, cascade on user delete, the checks on the new columns, and `move_stock` with a price twice under the same id applied once.
- Add the new table's checks to `supabase/tests/rls_isolation.sql`.
- **Staging first:** project `eiqgsvqisuhinmbgxuop`, through the Supabase MCP `apply_migration`. Run the SQL tests there.
- Production (`nhfpgjikyolrwmbmqrng`) comes in step 7.
- Add `ethanol_types` to `EXPORT_TABLES` and `EXPORT_ORDER` in `src/lib/exportData.js`. A test checks every exported table has an order.

### 3. API
- **`api/batches.ts`:**
  - `batchRow()` accepts `ethanol_type` (trimmed, 1–60, else null) for every plan.
  - `editRow()` accepts:
    - `price_per_gram` and `ethanol_type`, for every plan;
    - `ethanol_price_per_l` and `packaging_cost`, Pro only, through the same `calculator.advanced` check `sellerCosts()` uses.
  - Same bounds as on insert.
- **Inventory `PATCH`** (`kind: "bought"`) accepts an optional `paid`:
  - Pass it to `move_stock`.
  - On success, write the oil's `fragrance_notes.price_per_gram = unitPrice(paid, grams)` for that user, in the same request with the service role, scoped by `user_id`. Read `fragrance_notes`' key and RLS in `0000_baseline.sql`/0002 first, and upsert so the oil's other notes stay intact.
  - Return the new price per gram.
- **Supplies `PATCH`** (`kind: "bought"`) accepts `paid`: pass it to `move_supply`, then set `supplies.unit_cost = unitPrice(paid, amount)`.
- **Supplies `PATCH`** also accepts `{ id, unit_cost }` and `{ id, per_bottle }`.
- Return `price_paid` in both history endpoints.
- Every handler already checks auth and scopes by `user_id`. Keep that.
- Relative imports in `api/` need `.js`. The 12-function limit holds: add no new top-level `api/*.ts` file.
- Tests: `api/_lib/__tests__/inventory.test.ts`, `supplies.test.ts`, `batches.test.ts` (paid → per gram written, a bad paid refused, a Free edit of `ethanol_price_per_l` ignored or refused the same way insert does today).

### 4. Bench (`FragranceBlendCalculator.jsx`, `CostCard.jsx`, a small new `src/components/calc/EthanolType.jsx`)
- Add a data module `src/lib/ethanolTypes.js` (browser, RLS) with `list`, `add`, `setPrice` and `touch` (sets `last_used_at`).
- **The "Ethanol" select:**
  - It lists the user's types (most recently used first), then "Add a type…", which opens a name field.
  - A user with no types gets one, "Ethanol 96%", created on first use with no price.
- **Choosing a type** fills `ethanolPricePerL` from its saved price.
- **Typing a price:**
  - On blur, the price saves to the chosen type automatically. If the type had no price, this is its first price.
  - Show the result with `kx/SaveState` ("Saved for Supplier A 96%"). There is never a save button.
- **On log**, send `ethanol_type` (the type's name) and touch the type.
- **Where it sits:**
  - Free: under "Add details", next to the oil price.
  - Pro: the cost card's ethanol row. It is one field, not two: the cost card's ethanol field is the same state.
- **"Last paid" lines** under the oil, ethanol and packaging prices when the value came from a saved source. Use a sentence ("Last paid 2.40 a gram on 12 Dec."). No middle-dot strings (CLAUDE.md Phase 7 rules).
- **Packaging:** when the user has supplies marked `per_bottle` with a cost, the cost card's packaging field fills from `perBottlePack()`, with a line naming them. A typed value overrides it for this batch only.
- The tab draft (`calcDraft`) keeps the chosen type.
- The math is unchanged: the density never depends on the type.

### 5. Inventory and Supplies
- **The Bought row:**
  - Add an optional "Paid" field, with a visible label and 44 px targets like the existing boxes (see the M11 notes in CLAUDE.md).
  - Each oil shows "Last paid …" from its newest priced Bought movement. History lists the price paid.
- **Supplies:**
  - The same "Paid" field.
  - A "Cost each" field that saves on blur, like the warn level does.
  - A "Goes in every bottle" checkbox.

### 6. Journal
- **BatchEdit `FIELDS`:**
  - Add the oil price per g and the ethanol type for everyone.
  - Add the ethanol price per L and the bottle & packaging cost only when the plan has `calculator.advanced` (use `can()` from `src/lib/entitlements.js`).
- **BatchRecord:** when the plan is Pro and `batchEconomics(b)` is null, show "Add prices to see the cost per bottle." It opens Edit focused on the first price field.
- Editing a batch's price never changes the saved prices.

### 7. Finish
- **New strings:**
  - Every new user-facing string goes through the i18n layer (`src/i18n/messages`), English and Arabic together.
  - Mark the Arabic as drafts in the summary.
  - Keys must not contain dots inside a segment.
- **e2e `e2e/easy-pricing.spec.js`**, in EN and AR, phone (Pixel 7) and desktop, with axe:
  - add a type, type its price, reload, and see it filled;
  - Bought with Paid fills the Bench oil price;
  - per-bottle supplies fill packaging;
  - the Journal edit adds prices and the cost per bottle appears;
  - Free sees the ethanol type and price but no cost card.
  - Follow the fake-API patterns in the existing specs, e.g. `e2e/supplies.spec.js` and `e2e/stock-history.spec.js`.
- **Run and keep green:** `npm run lint` (0 warnings), `npm run typecheck`, `npm test`, `npm run build`, and the new and touched e2e specs. Local builds need placeholder `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.
- **Production migration:** under the standing access in CLAUDE.md, apply 0051 to production after staging passes.
  - Take row counts of `batches`, `inventory`, `inventory_movements`, `supplies`, `supply_movements` and `fragrance_notes` before and after, and report them.
  - The migration is additive. Show any destructive SQL to the owner first; there should be none.
- **Documentation:**
  - Update `CLAUDE.md` "Current phase" with a dated paragraph in the same style as the others: what was built, migration 0051 status and row counts, tests, what was not built, drafts for review.
  - Update the brief's status line.
- **Ship:**
  - Run `graphify update .`.
  - Commit and push to `claude/practical-feynman-v83ilb`, update PR Shiboob22/Perfume-Calculator-#71's title and body, and fix any CI failure.
  - Merge to `main` only after CI is green, as the standing access allows.

## Never

- Never drop or rewrite user data.
- Never delete a working feature.
- Never change a Free-vs-Pro gate beyond what is listed above.
- Never invent densities or handbook claims.
- Never put math in components.
- Never add a UI library.
- Never write batches or inventory straight from the browser (0011: they go through `/api`).
- Never force-push.

## Not in this round

- A measured density per ethanol type.
- A weighted-average cost.
- A currency per price.
- Deducting supplies automatically on log.
