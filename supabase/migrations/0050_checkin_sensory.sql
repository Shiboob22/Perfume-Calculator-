-- =====================================================================
-- 0050  Sensory fields on Journal notes (V2 audit row 12, owner 2026-12-07)
-- Six optional fields on batch_checkins: opening, heart and dry-down (one
-- line each), projection and sillage (soft / moderate / strong) and
-- longevity (the buyer page's five hour ranges, 0041). Written only through
-- /api/checkins, like the rest of the note. Additive: no row changes; the
-- content check is widened so a note may hold only sensory fields.
-- Down: 0050_checkin_sensory.down.sql.
-- =====================================================================

alter table public.batch_checkins
  add column if not exists opening text check (opening is null or char_length(opening) between 1 and 120),
  add column if not exists heart text check (heart is null or char_length(heart) between 1 and 120),
  add column if not exists drydown text check (drydown is null or char_length(drydown) between 1 and 120),
  add column if not exists projection text check (projection is null or projection in ('soft', 'moderate', 'strong')),
  add column if not exists sillage text check (sillage is null or sillage in ('soft', 'moderate', 'strong')),
  add column if not exists longevity text check (longevity is null or longevity in ('under2', 'h2to4', 'h4to8', 'h8to12', 'over12'));

alter table public.batch_checkins drop constraint if exists batch_checkins_content;
alter table public.batch_checkins add constraint batch_checkins_content check (
  (not skipped and (note is not null or rating is not null or opening is not null or heart is not null
    or drydown is not null or projection is not null or sillage is not null or longevity is not null))
  or (skipped and note is null and rating is null and scheduled_day is not null
    and opening is null and heart is null and drydown is null
    and projection is null and sillage is null and longevity is null)
);
