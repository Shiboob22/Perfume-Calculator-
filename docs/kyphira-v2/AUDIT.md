# Kyphira V2 brief: audit against the repo

2026-12-06, `main` at `a099a87`. Read against "Kyphira V2 Master Product Transformation Directive" (owner, 2026-12-06).
The owner's answers before this audit: keep the current look (Paper/ink, resin, Instrument fonts; the brief's green palette and Cormorant/Inter/Plex Mono are not adopted), keep the one menu row on wide screens (no sidebar), audit first and choose from the findings.

Status: **VERIFIED** (code + passing tests), **DEFECTS**, **PARTIAL**, **MISSING**, **UNVERIFIED** (exists, not checked this session).
Priority: P0 data/security/correctness, P1 major product, P2 refinement, P3 later.

## Baseline (this session, Linux container)

| Check | Result |
|---|---|
| `npm run lint` | 0 errors, 4 warnings (hook deps in `Batches.jsx:255`, `Inventory.jsx:43`, `PerfumeSearch.jsx:567`, `I18nProvider.jsx:66`) |
| `npm run typecheck` | pass |
| `npx vitest run` | 121 files, 1,295 tests, all pass |
| `npm run build` (placeholder Supabase env) | pass; prerender 40 pages; SSR warning: `useLayoutEffect` in `useFlip` via `MethodSequence` (harmless, noisy) |
| `scripts/check-bundle.mjs` | pass (no secrets, no private handbook terms, GSAP chunks lazy) |
| Playwright e2e | not run this session |
| Migrations | 0000–0043 applied on staging and production (0043 `owner_dashboard` is applied but not described in `CLAUDE.md`) |

## By area

| Brief § | Area | Status | Where | Note | P |
|---|---|---|---|---|---|
| 11 | Volume and weight basis, densities | VERIFIED | `src/lib/calc/basis.ts`, `density.ts`, `solve.ts` | Basis stored on the batch; measured density wins; blank density warns | — |
| 11 | Reverse from oil | VERIFIED | `solveFromOil` | | — |
| 11 | Raise / lower strength (add oil or alcohol) | VERIFIED | `adjustConcentration` | Both bases, reports unreachable targets and the closest reachable | — |
| 11 | Multi-bottle run, overfill | VERIFIED | `solveRun` | | — |
| 11 | Multi-ingredient blend | VERIFIED | `mixture.ts`, `calc/BlendEditor.jsx` | Free 3 materials, Pro unlimited | — |
| 11 | Independent oracle tests | VERIFIED | `oracle.test.ts` | Incl. seeded property tests | — |
| 11 | Production loss / yield estimate | BUILT 2026-12-06 | `0047_batch_yield`, `batchYield()` in `orderPlan.ts`, batch Edit form | Free; yield vs the mix in the Journal record, used by the short-mix check | — |
| 11 | IFRA limits per ingredient | MISSING | — | Not in the handbooks; needs a licensed data source and owner's yes | P3 |
| 15 | Cost, per bottle, margin, markup, retail, friend price | VERIFIED | `src/lib/calc/cost.ts`, `calc/CostCard.jsx` | Pro, in the Bench; no separate Costing room (owner's layout) | — |
| 15 | Overhead, wastage, break-even | BUILT 2026-12-07 | `0048_batch_overhead_wastage`, cost card | Built by the owner | — |
| 15 | Cost snapshot on the batch | VERIFIED | `0022_batch_seller_costs`, `batches` columns | Prices stored per batch, so history keeps its costs | — |
| 12 | Batch notes by milestone, tags, rating, curve, compare | VERIFIED | `components/journal/*`, `restTracker.ts`, `curve.ts` | | — |
| 12 | Free-form research notes not tied to a batch (entry types) | BUILT 2026-12-06 | `0045_research_notes`, Journal → Notes | Candidate 3, Free | — |
| 12 | Photos / attachments | MISSING | — | Owner's D5: needs a yes and storage cost | P2 |
| 12 | Detailed sensory fields (opening, heart, dry-down, projection, sillage, longevity) | BUILT 2026-12-07 | `0050_checkin_sensory`, Journal note "More detail" | Free; Soft / Moderate / Strong, longevity in the buyer page's hour ranges | — |
| 13 | Batch record, number, pours, lot, supplier | VERIFIED | `0015_batch_record`, `0031`, `0032` | | — |
| 13 | Batch lifecycle states (blended → maturing → approved → bottled) | BUILT 2026-12-06 | `0046_batch_states`, Journal batch page | Candidate 4, Free: Resting / Ready / Set aside; bottling stays on orders | — |
| 13 | Release by evaluation, not days | BUILT 2026-12-06 | "Mark ready" in the Journal | Owner kept D1 (day 90 = ready) and added an early mark by smelling | — |
| 13 | Idempotent logs, no duplicate deduction | VERIFIED | client ids in `outbox.js`, API idempotent on id, `deduct_oil_g` on fresh log only | | — |
| 14 | Oil stock, low-stock threshold, restock, no negative stock | VERIFIED | `inventory`, `0019_inventory_non_negative`, `api/inventory.ts` | | — |
| 14 | Stock movement history (purchase, use, waste, correction) | BUILT 2026-12-06 | `0044_inventory_movements`, `move_stock()`, Inventory History | Candidate 1, shipped after this audit | — |
| 14 | Bottles, caps, labels, packaging, alcohol as stock | BUILT 2026-12-07 | `supplies`, `api/_lib/supplies.ts`, `inventory/Supplies.jsx` | Counted by hand (0049); no automatic deduction | P2 |
| 14 | Work in progress / finished bottles as stock | PARTIAL | order queue's To bottle / bottled | Tracked per order, not as stock | P2 |
| 14 | Lots and purchase price per lot | PARTIAL | lot on the batch | Not on inventory | P2 |
| 16 | Catalog search, Atlas, related, family | VERIFIED (code) / UNVERIFIED (relevance) | `PerfumeSearch.jsx`, `atlas/*`, `api/search.ts` | Fuzzy ranking in the database | — |
| 16 | Favourites | MISSING | — | Wardrobe holds owned bottles; no "saved" list | P3 |
| 17 | Selector, Nose with reasons | VERIFIED | `src/lib/selector/`, `nose/` | Golden tests on real rows | — |
| 10 | Dashboard of what needs attention | PARTIAL | Bench cards (resting, orders, formulas), Journal "Smell today", nav badge | Notes due and low stock joined the Bench's row 2026-12-06 (candidate 2) | — |
| 18 | Analytics | PARTIAL | Journal patterns (Pro), order History profit and discounts | No production or consumption reports | P2 |
| 09 | App shell | VERIFIED | `AppNav.jsx` | Phone bar + wide row (owner's H3). Sidebar not adopted | — |
| 06 | Design tokens, contrast tests | VERIFIED | `theme.js`, `tailwind.config.js`, contrast unit tests | Brief's palette not adopted (owner) | — |
| 07 | The Institute | VERIFIED | Library, 15 guides EN/AR, glossary | Already exists under another name | — |
| 08 | Public site | VERIFIED | home scroll scene, imagery, Pricing, guides | Brief's seven-chapter rewrite not started (lowest priority in the brief itself) | P3 |
| 20 | RLS, API-only writes for batches/inventory | VERIFIED on staging | `supabase/tests/rls_isolation.sql` (118 checks, 2026-11-19) | Not rerun this session | — |
| 22–23 | Responsive, WCAG | UNVERIFIED this session | axe specs in `e2e/` | Needs a Playwright run; real VoiceOver/TalkBack never done | P1 |
| 24 | Performance | UNVERIFIED this session | Lighthouse 2026-11-24: EN home 100, AR 88–93 | Not remeasured | P2 |
| — | Lint warnings, SSR `useLayoutEffect` noise | DEFECTS (minor) | see Baseline | Missing hook deps can mean stale closures | P2 |

## What the brief asks for that conflicts with owner decisions

Green palette and Cormorant/Inter/Plex Mono (declined 2026-12-06), desktop sidebar (declined), a separate Costing room (owner placed cost in the Bench), photos (D5, storage cost), IFRA and numerical olfactory scores (not in the handbooks), "proceed without approval" (owner's rules: plan first).

## Candidates for the next build (owner to pick)

1. **Stock movement ledger (P1).** New `inventory_movements` table (purchase, log use, waste, correction; owner RLS; API-only writes), written in the same transaction as every stock change, history shown in Inventory. Additive migration, no data rewritten.
2. **Bench overview (P1).** One "Needs you" block on the Bench from data already loaded: notes due, low stock, orders to bottle. No migration.
3. **Research notes (P1).** Journal notes not tied to a batch (an oil, a test, an idea). Additive table.
4. **Batch states + release by tasting (P1).** Built 2026-12-06 (0046): D1 kept, plus Mark ready early and Set aside.
5. **Lint warnings and SSR noise (P2).** Built 2026-12-06: lint 0 warnings, no SSR `useLayoutEffect` warning.

Candidates 1–3 were also built on 2026-12-06 (see the table).
