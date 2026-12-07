-- 0045 · Research notes (owner's go-ahead 2026-12-06, Kyphira V2 audit item 3).
--
-- Journal notes not tied to a batch: an oil, a test, an idea. Free for
-- everyone (owner). Owner-only, written straight from the browser (RLS alone),
-- like recipes. `about` is an optional short line; `body` the note. 500 notes
-- per user stops runaway writes (not a plan limit). Additive: no existing row
-- changes. Down: 0045_research_notes.down.sql.

create table if not exists public.research_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  about text check (about is null or char_length(about) <= 120),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_notes_user_time on public.research_notes (user_id, created_at desc);

-- SECURITY INVOKER: RLS applies, so the count only sees the caller's rows.
create or replace function public.research_note_before_write() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.research_notes where user_id = new.user_id) >= 500 then
      raise exception 'too many research notes' using errcode = '54000';
    end if;
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end $$;
drop trigger if exists research_notes_before_write on public.research_notes;
create trigger research_notes_before_write before insert or update on public.research_notes
  for each row execute function public.research_note_before_write();

alter table public.research_notes enable row level security;
drop policy if exists research_notes_own on public.research_notes;
create policy research_notes_own on public.research_notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.research_notes from anon;

comment on table public.research_notes is
  'Research notes (0045): Journal notes not tied to a batch. Owner-only, written from the browser.';
