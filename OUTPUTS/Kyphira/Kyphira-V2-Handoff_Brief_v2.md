# Kyphira V2: handoff

2026-12-12. Supersedes v1 (2026-12-06).

- `main` is at `07e5d9b`, and that release is live on production.
- The working branch `claude/practical-feynman-v83ilb` is at `6e74087`, 10 commits behind `main`. Everything on it is already in `main`.

## 1. The goal

Work through the owner's "Kyphira V2 Master Product Transformation Directive" without throwing away what already works:

- the audit is `docs/kyphira-v2/AUDIT.md`;
- build only the rows the owner picks, one at a time, with a plan approved before each.

Owner's standing answers:

- One menu row on wide screens; no sidebar.
- Ask first on pricing, Free vs Pro, spending money, licensing data, deleting user data, and removing features.

**Changed since v1, the look.** The owner has since applied a new brand himself, "Identity L+" (2026-12-08 to 12-10). It is described below. The v1 answer "keep Paper/ink, resin, Instrument fonts" no longer holds.

## 2. Current state

### Builds since v1

All four are merged and live. Their migrations are on staging and production, and production data was unchanged after each.

| # | Build | Migration | Plan |
|---|---|---|---|
| 6 | Batch yield: "Yield: 48 mL, 4% less than the 50 mL the mix came to" in the Journal record; recorded in the batch's Edit form | 0047 | Free |
| 7 | Overhead, wastage and break-even in the cost card (built by the owner) | 0048 | Pro |
| 8 | Supplies as stock: bottles, caps, labels and packaging in Inventory, recorded by hand (Bought / Used / Counted) with a history; low ones join the Bench's "Low on…" line; nothing is deducted automatically | 0049 | Pro (inventory) |
| 9 | Sensory fields on Journal notes: under "More detail", Opening / Heart / Dry-down (one line each), Projection and Sillage (Soft / Moderate / Strong), Longevity (the buyer page's hour ranges); shown in Compare notes | 0050 | Free |

Production counts at the last check (2026-12-07): 54 batches, 88 check-ins, 4 inventory rows, 6 orders.

### The rebrand on `main` (owner's own commits)

Ten commits, `3585885` to `07e5d9b`:

- assets in `brand/`;
- the rules in `AGENTS.md`;
- tokens in `src/styles/brand-tokens.css` and `src/styles/brand-rooms.css`;
- room, component and public-page identity;
- daylight photography;
- the home page's chant replaced by a bench sound;
- the public navigation;
- the Arabic home copy.

There are no migrations and no API changes in these commits. What it brings:

- **Colours:** enamel, cobalt, tomato and mustard.
- **Fonts:** Bricolage Grotesque, Courier Prime for numbers, and Lalezar and Almarai for Arabic.
- **Tagline:** "Grams, not guesses." / «بالجرام، مش بالتخمين.»
- **Voice:** warm Egyptian Arabic.

### CI on `main` is red

On `07e5d9b`, the `check` job passes. The `e2e` job has 5 failures out of 929 passed and 156 skipped:

| Spec | Projects | Error |
|---|---|---|
| `e2e/a11y.spec.js:20` "accessibility: /" | phone, desktop | axe `color-contrast` on the home page, element `.mt-2.text-sm` |
| `e2e/living-handbook.spec.js:45` "axe: /" | phone, desktop | the same home-page contrast check |
| `e2e/journal-room.spec.js:92` "a batch logged on the bench shows up resting in the Journal" | phone | the h1 "Let it rest." resolves but is `visibility: hidden` |

Not investigated yet. The first two are most likely one text colour from the new tokens that falls below 4.5:1.

## 3. Files involved

Docs:

- `docs/kyphira-v2/AUDIT.md`: builds 6–9 are marked BUILT. The overhead row was corrected; it used to say MISSING.
- `CLAUDE.md` → "Current phase": one paragraph per build, up to 0050. It does not describe the rebrand yet.
- `AGENTS.md`: the owner's rebrand rules and the brand system.

Build 6, yield:

- `supabase/migrations/0047_batch_yield.sql`
- `src/lib/calc/orderPlan.ts` (`batchYield`, `mixMl`, `shortMix`)
- `src/components/BatchEdit.jsx`
- `supabase/tests/batch_yield.sql`
- `e2e/batch-yield.spec.js`

Build 7, overhead and wastage (the owner's):

- `supabase/migrations/0048_batch_overhead_wastage.sql`
- `src/lib/calc/cost.ts` (`breakEven`)
- `src/components/calc/CostCard.jsx`

Build 8, supplies:

- `supabase/migrations/0049_supplies.sql` and its `.down.sql`
- `api/_lib/supplies.ts`, `api/inventory.ts` (`?resource=supplies`)
- `src/lib/fragranceApi.js` (`supplyLow` and the supply calls)
- `src/components/inventory/Supplies.jsx`, `src/components/Inventory.jsx`, `src/components/BenchNeeds.jsx`
- `src/lib/exportData.js`
- `supabase/tests/supplies.sql` (14 checks)
- `api/_lib/__tests__/supplies.test.ts`
- `e2e/supplies.spec.js`

Build 9, sensory fields:

- `supabase/migrations/0050_checkin_sensory.sql` and its `.down.sql`
- `api/_lib/checkin.ts` (`parseCheckIn`, `sensoryOf`), `api/checkins.ts`
- `src/components/journal/JournalRoom.jsx` (`NoteEditor`, `Compare`)
- `supabase/tests/checkin_sensory.sql` (8 checks)
- `api/_lib/checkin.test.ts`
- `e2e/checkin-sensory.spec.js`

Strings: `src/i18n/messages/en.js` and `ar.js`. The new keys are `batches.edit.yield*`, `journal.page.record.yield.*`, `inventory.supplies.*`, `errors.supply_cap` and `journal.page.sensory.*`.

## 4. What changed

- **Database:** four additive migrations; no data rewritten.
  - 0047 adds `batches.yield_ml`.
  - 0048 adds overhead and wastage on batches.
  - 0049 adds `supplies`, `supply_movements` and `move_supply()`. Reads are owner-only, writes go through the API only, and both tables are in the export.
  - 0050 adds six optional columns to `batch_checkins` and widens the content check, so a note may hold only sensory fields.
- **Journal:**
  - the record shows the yield;
  - the note editor has "More detail". The fields open above Save, so Save does not move on phones while they are closed.
- **Inventory:** a Supplies section with add, Record, warn level, History and Delete (with a second tap).
- **Bench:** low supplies join the "Low on…" line.
- **Look and copy:** the owner's rebrand, across the whole site and app.

## 5. What failed, and why

| Failure | Why | Fix |
|---|---|---|
| CI coverage 99.87%, below the required 100% | `breakEven`'s zero-bottle branch (from build 7) had no test | Test added (`48c9135`) |
| Applying 0049 to production timed out | The Supabase connector waited for a confirmation nobody answered | Applied after the owner said "apply 0049 to production" |
| Export labels test after 0049 | The two new tables had no EN or AR labels | Labels added |
| `checkin-sensory.spec` "Save moves down" | On-screen positions change with scrolling | The test now checks document order instead |
| `main` e2e red after the rebrand | See section 2 | **Open** |
| 34 `visual.spec` failures on Linux | The saved images were made on macOS | Known; CI skips them |

## 6. Next step

1. **Decide which rule governs `main`.**
   - `CLAUDE.md`'s standing access lets Claude merge to `main` and apply migrations once tests are green.
   - `AGENTS.md` (the rebrand) says: never commit to `main`, merge, deploy or push without the owner's explicit OK.
   - Ask the owner which one applies now.
2. **Fix `main`'s e2e** (section 2): the home-page contrast and the hidden Journal h1 on phones. Find the root cause; never skip a test.
3. **Update `CLAUDE.md`.** Its "Visual design" line still says Scent Ledger v3 paper/ink, and it says nothing about the rebrand. Point it to `AGENTS.md` and the token files.
4. **Arabic room names disagree.**
   - `ar.js` on `main` still has «طاولة الخلط» for the Bench 19 times, and the rebrand's «الترابيزة» 9 times.
   - The owner picks one, then it is applied everywhere.
   - The same goes for the voice: the review word lists were simple MSA; the rebrand wants warm Egyptian.
5. **Arabic drafts to review:**
   - `journal.page.sensory.*` (الافتتاحية، القلب، الختام، الفوحان، الأثر، الثبات; «الختام» and «الثبات» are the two to check);
   - `inventory.supplies.*`;
   - the yield lines;
   - `journal.page.state.*`;
   - `journal.notes.*`;
   - `calc.needs.*`.
6. **Check on a real phone, signed in on the live site:**
   - the note editor's More detail;
   - Supplies;
   - the yield line;
   - the Bench's Low on line.
7. **Next build: the owner picks.** The open rows in `AUDIT.md`:
   - lots with a purchase price on inventory (P2, Pro);
   - production and consumption reports (P2; plan to decide);
   - finished bottles as stock (P2);
   - Favourites (P3);
   - photos (P2: needs the owner's yes and a storage cost);
   - IFRA limits (P3: needs licensed data and the owner's yes).

   Also not built from builds 6–9:
   - sensory fields in the quick-note sheet, Batch compare, the curve and the batch card;
   - deducting supplies on log or bottling, and supply cost in the cost card;
   - yield in the cost per bottle.
8. **Housekeeping:**
   - rerun all of `supabase/tests/rls_isolation.sql` on staging;
   - regenerate `src/lib/database.types.ts`, which lacks 0042–0050;
   - bring `claude/practical-feynman-v83ilb` up to `main` before new work.

**Destructive down migrations: show the SQL to the owner before running any of them.**

- `0049_supplies.down.sql` drops every supply and its history.
- `0050_checkin_sensory.down.sql` drops every sensory field written. A note holding only sensory fields must be removed or given a line first, or the old check fails.
