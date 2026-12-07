-- 0048 · Overhead per batch (owner's go-ahead 2026-12-07, V2 audit P2 row
-- "Overhead, wastage, break-even"; wastage left out: the real bottle count
-- already carries it). Pro, like the other 0022 cost columns: stored only
-- with calculator.advanced. Additive: every existing batch reads null.
-- Down: 0048_batch_overhead.down.sql.
alter table public.batches add column if not exists overhead_cost numeric;
alter table public.batches drop constraint if exists batches_overhead_cost_check;
alter table public.batches add constraint batches_overhead_cost_check
  check (overhead_cost is null or overhead_cost between 0 and 1000000);
