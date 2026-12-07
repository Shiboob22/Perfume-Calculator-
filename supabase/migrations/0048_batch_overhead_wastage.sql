-- What a batch lost to overhead and waste (P2 cost). Overhead is a flat cost
-- per batch (rent, labels, shipping). Wastage is the share of materials lost
-- to spills, evaporation and residue, in percent. Both optional; the API only
-- stores them in an edit by the batch owner. NULL = none, so existing rows
-- are untouched. Additive.

alter table public.batches
  add column overhead_cost numeric,
  add column wastage_pct   numeric;

alter table public.batches
  add constraint batches_overhead_wastage_sane check (
    (overhead_cost is null or (overhead_cost >= 0 and overhead_cost <= 10000000)) and
    (wastage_pct   is null or (wastage_pct >= 0 and wastage_pct < 100))
  );
