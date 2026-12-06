-- Undo 0046. DESTRUCTIVE: drops every batch's ready / set-aside mark (the
-- batches themselves stay). Deploy code that no longer sends `state` first.
alter table public.batches drop constraint if exists batches_state_check;
alter table public.batches drop column if exists state_at;
alter table public.batches drop column if exists state;
