-- The seller's preferred margin (share of the selling price, %), used by the
-- Journal's per-size price table. Optional; null means the cost card's
-- default (60). Owner-only under RLS (0007), so no policy changes.
-- Existing rows are untouched.
alter table public.profiles
  add column margin_pct numeric check (margin_pct is null or (margin_pct >= 0 and margin_pct <= 95));
