-- Undo 0049. DESTRUCTIVE: drops every supply and its history.
drop function if exists public.move_supply(uuid, uuid, text, numeric, uuid);
drop table if exists public.supply_movements;
drop table if exists public.supplies;
