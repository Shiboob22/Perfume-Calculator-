-- 0046 · Batch states (owner's go-ahead 2026-12-06, Kyphira V2 audit item 4).
--
-- D1 stands: a batch is ready at day 90 on its own. A state lets the owner
-- mark it ready earlier by smelling it, or set aside a batch that did not
-- work (it leaves notes due, reminders and the badge). Free for everyone.
--   resting   (default) the day counter decides
--   ready     marked ready on state_at
--   set_aside set aside on state_at
-- Written only through PATCH /api/batches (0011). Additive: every existing
-- batch reads 'resting', so nothing about it changes.
-- Down: 0046_batch_states.down.sql.

alter table public.batches
  add column if not exists state text not null default 'resting',
  add column if not exists state_at timestamptz;

alter table public.batches drop constraint if exists batches_state_check;
alter table public.batches add constraint batches_state_check
  check (state in ('resting', 'ready', 'set_aside') and ((state = 'resting') = (state_at is null)));
