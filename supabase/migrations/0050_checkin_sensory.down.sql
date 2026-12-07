-- Down for 0050. Destructive: drops the sensory fields people wrote.
-- A note holding only sensory fields would break the old check, so those
-- rows must be removed or given a line first.
alter table public.batch_checkins drop constraint if exists batch_checkins_content;
alter table public.batch_checkins
  drop column if exists opening, drop column if exists heart, drop column if exists drydown,
  drop column if exists projection, drop column if exists sillage, drop column if exists longevity;
alter table public.batch_checkins add constraint batch_checkins_content check (
  (not skipped and (note is not null or rating is not null))
  or (skipped and note is null and rating is null and scheduled_day is not null)
);
