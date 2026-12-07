-- Undo 0048. DESTRUCTIVE: drops every recorded overhead (batches stay).
alter table public.batches drop constraint if exists batches_overhead_cost_check;
alter table public.batches drop column if exists overhead_cost;
