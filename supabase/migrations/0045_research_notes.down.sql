-- Undo 0045. DESTRUCTIVE: drops every user's research notes. Deploy code that
-- no longer reads research_notes first.
drop table if exists public.research_notes;
drop function if exists public.research_note_before_write();
