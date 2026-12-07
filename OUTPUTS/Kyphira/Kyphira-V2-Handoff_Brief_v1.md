# Kyphira V2: handoff

2026-12-06. Branch `claude/practical-feynman-v83ilb`, `main` at `0965f2c` (same commit).

## 1. The goal

Work through the owner's "Kyphira V2 Master Product Transformation Directive" without throwing away what already works:

- Audit the brief against the repo first (`docs/kyphira-v2/AUDIT.md`).
- Then build only the candidates the owner picks, one at a time, with a plan approved before each.

Owner's standing answers:

- Keep the current look: Paper/ink, resin, Instrument fonts. The brief's green palette and its fonts are not adopted.
- Keep the one menu row on wide screens; no sidebar.
- Ask first on pricing, Free vs Pro, spending money, licensing data, deleting user data, and removing features.

## 2. Current state

All five audit candidates are built, tested, merged to `main` and pushed. The migrations are on staging and production.

| # | Build | Migration | Plan |
|---|---|---|---|
| 1 | Stock history: every stock change is recorded, and each oil has a History fold in Inventory | 0044 | Pro (inventory) |
| 2 | Bench "Needs you": "N notes due" and "Low on X" lines at the end of the Bench's row | none | notes Free, low stock Pro |
| 3 | Research notes: Journal → Notes, notes not tied to a batch | 0045 | Free |
| 4 | Batch states: Mark ready early / Set aside / Back to resting | 0046 | Free |
| 5 | Lint: 0 warnings, and no SSR `useLayoutEffect` warning | none | — |

Checks on the last commit:

- lint 0 warnings, typecheck passes, Vitest 1,306 tests pass, and the build passes;
- Journal, order and Bench e2e specs are green (EN/AR, phone and desktop, axe);
- production row counts were unchanged after each migration; after 0046, all 58 batches read `resting`.

Nothing is waiting on an answer from the owner. The next step is the owner's pick.

## 3. Files involved

Docs:

- `docs/kyphira-v2/AUDIT.md`: the audit; candidates 1–5 are marked built.
- `CLAUDE.md` → "Current phase": one paragraph per build.

Plan 1, stock history:

- `supabase/migrations/0044_inventory_movements.sql` and its `.down.sql`
- `api/inventory.ts`, `api/batches.ts`
- `src/components/Inventory.jsx`
- `supabase/tests/move_stock.sql`
- `e2e/stock-history.spec.js`

Plan 2, Bench Needs you:

- `src/components/BenchNeeds.jsx`
- `e2e/bench-needs.spec.js`

Plan 3, research notes:

- `supabase/migrations/0045_research_notes.sql`
- `src/components/journal/ResearchNotes.jsx`, `src/lib/researchNotes.js`
- `supabase/tests/research_notes.sql`
- `e2e/research-notes.spec.js`

Plan 4, batch states:

- Database: `supabase/migrations/0046_batch_states.sql` (and `.down.sql`); check `supabase/tests/batch_states.sql`
- API: `api/batches.ts` (`PATCH {id, state}`), `api/_lib/reminders.ts`
- Rules: `src/lib/journal.js` (`isReady`, `setAside`), `src/lib/calc/orderPlan.ts` (`readyAt`), `src/lib/orders.js`
- Data access: `src/lib/benchData.ts`, `src/lib/benchApi.js`
- Screen: `src/components/journal/JournalRoom.jsx`
- Strings: `src/i18n/messages/en.js` and `ar.js` (`journal.page.state.*`)
- e2e: `e2e/batch-states.spec.js`

Plan 5, lint:

- `src/motion/flip.js`, plus four `eslint-disable` lines, each with its reason, in `Batches.jsx`, `Inventory.jsx`, `PerfumeSearch.jsx` and `I18nProvider.jsx`

## 4. What changed

- **Database:**
  - 0044 adds `inventory_movements` and `move_stock()`. Every stock change in `/api` now goes through it.
  - 0045 adds `research_notes`: owner-only by RLS, at most 500 per user.
  - 0046 adds `batches.state` and `state_at`. All three are additive; no data was rewritten.
- **Journal:**
  - a Batches / Notes switch;
  - a batch's page has Mark ready / Set aside / Back to resting;
  - a set-aside batch leaves Smell today, the badge, "Note due" and reminders, and sorts last;
  - a batch marked ready early moves its orders' "ready from" date to that day.
- **Bench:** two optional lines (notes due, low stock) at the end of the row of short lines.
- **Inventory:** each oil has a kind (Bought / Lost or spilt / Weighed on the scale), an amount, Record, and a History fold.
- **Strings:** new EN strings, with AR drafts for every one.

## 5. What failed, and why

| Failure | Why | Fix |
|---|---|---|
| `orders.test.js` failed after plan 4 | Rows now carry `readyAt`, which the test did not expect | Test updated, plus a case for a batch marked ready |
| `journal-phone.spec` failed | On phones the new state buttons pushed Save below the bottom bar | Moved the buttons after the note, next to the reminder bell |
| `hold.spec.js` failed during plan 3 | The Bench's Needs you lines sat under the resting card and moved what followed it when they arrived | The lines now come last in the row |
| 34 failures in the full e2e run | All 34 are `visual.spec` screenshot comparisons; the saved images were made on macOS, and the font rendering differs on Linux | Not fixed: known, and CI skips them |

## 6. Next step

1. The owner reviews the Arabic drafts:
   - `journal.page.state.*`: «علّمها جاهزة», «ضعها جانبًا», «أعِدها إلى الراحة»;
   - `journal.notes.*`, `calc.needs.*`, and the Inventory kinds.
2. Check the deployed site on a real phone: the Journal batch page, Notes, and the Bench lines.
3. The owner picks the next build. The open rows in `AUDIT.md`, all P2:
   - a yield field on a batch;
   - overhead and wastage in cost;
   - structured sensory fields;
   - bottles, caps and packaging as stock;
   - lots on inventory;
   - production reports.
   - Photos still need the owner's yes and a storage cost (D5).
4. Housekeeping when convenient:
   - rerun all of `supabase/tests/rls_isolation.sql` on staging;
   - regenerate `src/lib/database.types.ts`, which lacks 0042–0046;
   - make Linux baselines for `visual.spec` if CI should run it.

Undoing 0046 (`0046_batch_states.down.sql`) would throw away every ready and set-aside mark. Show that SQL to the owner before running it.
