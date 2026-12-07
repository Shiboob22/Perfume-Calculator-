-- Undo 0044. DESTRUCTIVE: drops every user's stock history. Stock numbers
-- themselves (inventory) are untouched. Deploy code that no longer calls
-- move_stock() first.
drop function if exists public.move_stock(uuid, uuid, text, numeric, uuid, uuid);
drop table if exists public.inventory_movements;
