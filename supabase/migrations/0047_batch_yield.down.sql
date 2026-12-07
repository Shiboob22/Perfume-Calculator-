-- Undo 0047. DESTRUCTIVE: drops every recorded yield (the batches themselves
-- stay). Deploy code that no longer sends or reads `yield_ml` first.
alter table public.batches drop constraint if exists batches_yield_ml_check;
alter table public.batches drop column if exists yield_ml;
