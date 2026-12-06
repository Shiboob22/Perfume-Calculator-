-- 0044 · Stock history (owner's go-ahead 2026-12-06, Kyphira V2 audit item 1).
--
-- inventory holds one number per oil; until now a change left no trace.
--   1. inventory_movements: one row per change (bought, batch, lost,
--      counted), read by its owner, written only by move_stock().
--   2. move_stock(): changes the stock and writes the row in one
--      transaction, under the inventory row's lock. Stock never goes below
--      0; the row records what really happened (delta = after - before).
--      A movement id sent twice is applied once (retries, double taps).
--
-- Additive and re-runnable. No existing row changes; no backfill (history
-- starts when this ships). restock_inventory() is kept for rollback.

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id uuid not null references public.fragrances (id) on delete cascade,
  kind text not null check (kind in ('bought', 'batch', 'lost', 'counted')),
  delta_g numeric not null,
  stock_after_g numeric not null check (stock_after_g >= 0),
  batch_id uuid references public.batches (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists inventory_movements_oil_time
  on public.inventory_movements (user_id, fragrance_id, created_at desc);

alter table public.inventory_movements enable row level security;
drop policy if exists inventory_movements_read_own on public.inventory_movements;
create policy inventory_movements_read_own on public.inventory_movements for select to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.inventory_movements from anon, authenticated;
revoke all on public.inventory_movements from anon;

-- Returns the inventory row after the change, or null when the user does
-- not track this oil (nothing is written then).
create or replace function public.move_stock(
  p_user uuid, p_fragrance uuid, p_kind text, p_grams numeric,
  p_batch uuid default null, p_id uuid default null
) returns public.inventory
language plpgsql
set search_path = ''
as $$
declare
  inv public.inventory;
  before_g numeric;
  after_g numeric;
begin
  if p_kind not in ('bought', 'batch', 'lost', 'counted') or p_grams is null or p_grams < 0 then
    raise exception 'move_stock: invalid kind or grams' using errcode = '22023';
  end if;

  select * into inv from public.inventory
   where user_id = p_user and fragrance_id = p_fragrance
   for update;
  if not found then return null; end if;

  -- Checked under the row lock, so a concurrent repeat waits and then sees it.
  if p_id is not null and exists (
    select 1 from public.inventory_movements where id = p_id and user_id = p_user
  ) then
    return inv;
  end if;

  before_g := inv.stock_g;
  after_g := case p_kind
    when 'counted' then p_grams
    when 'bought' then inv.stock_g + p_grams
    else greatest(inv.stock_g - p_grams, 0)
  end;

  update public.inventory set stock_g = after_g, updated_at = now()
   where user_id = p_user and fragrance_id = p_fragrance
   returning * into inv;

  insert into public.inventory_movements (id, user_id, fragrance_id, kind, delta_g, stock_after_g, batch_id)
  values (coalesce(p_id, gen_random_uuid()), p_user, p_fragrance, p_kind, after_g - before_g, after_g, p_batch);

  return inv;
end
$$;

revoke all on function public.move_stock(uuid, uuid, text, numeric, uuid, uuid) from public, anon, authenticated;
grant execute on function public.move_stock(uuid, uuid, text, numeric, uuid, uuid) to service_role;

comment on table public.inventory_movements is
  'Stock history (0044): one row per change, written by move_stock() in the same transaction as the stock.';
