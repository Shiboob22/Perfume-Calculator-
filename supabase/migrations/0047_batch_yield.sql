-- 0047 · Batch yield (owner's go-ahead 2026-12-06, Kyphira V2 audit, P2 row
-- "Production loss / yield"). What a batch really gave once bottled, in mL,
-- recorded after the fact in the batch's Edit form. Free for everyone, like
-- the actual grams. Optional: null = not recorded. Written only through
-- PATCH /api/batches (0011). Additive: every existing batch reads null.
-- Down: 0047_batch_yield.down.sql.

alter table public.batches
  add column if not exists yield_ml numeric;

alter table public.batches drop constraint if exists batches_yield_ml_check;
alter table public.batches add constraint batches_yield_ml_check
  check (yield_ml is null or (yield_ml > 0 and yield_ml <= 100000));
