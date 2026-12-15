-- 0051 · Easy pricing and ethanol types (owner-approved plan 2026-12-15).
--
-- Type a price once, at the moment you buy; the Bench fills it in and the
-- Journal can show the cost.
--   1. ethanol_types: the user's own named ethanols ("Supplier A 96%"),
--      each with the last price paid per litre. Owner-only, written straight
--      from the browser like recipes (0045 pattern); the density stays the
--      handbook's 0.81 until the user measures it — no density lives here.
--   2. batches.ethanol_type: the type's name on the batch, written only
--      through /api.
--   3. price_paid on both movement tables (0044/0049): what a bought change
--      cost in total. move_stock/move_supply take it as p_price and still
--      apply a repeated movement id only once.
--   4. supplies.unit_cost and supplies.per_bottle: what one bottle or cap
--      costs, and whether it goes in every bottle (the Bench's packaging).
--
-- Additive and re-runnable; no existing row changes. Down:
-- 0051_easy_pricing.down.sql (drops the columns and the table).

create table if not exists public.ethanol_types (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  price_per_l numeric check (price_per_l is null or (price_per_l >= 0 and price_per_l <= 1000000)),
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One entry per name per user, whatever the padding or case.
create unique index if not exists ethanol_types_user_name
  on public.ethanol_types (user_id, lower(btrim(name)));
create index if not exists ethanol_types_user_recent
  on public.ethanol_types (user_id, last_used_at desc nulls last, created_at desc);

-- SECURITY INVOKER: RLS applies, so the count only sees the caller's rows.
create or replace function public.ethanol_type_before_write() returns trigger
language plpgsql set search_path = public as $$
begin
  new.name := btrim(new.name);
  if tg_op = 'INSERT' then
    if (select count(*) from public.ethanol_types where user_id = new.user_id) >= 50 then
      raise exception 'too many ethanol types' using errcode = '54000';
    end if;
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end $$;
drop trigger if exists ethanol_types_before_write on public.ethanol_types;
create trigger ethanol_types_before_write before insert or update on public.ethanol_types
  for each row execute function public.ethanol_type_before_write();

alter table public.ethanol_types enable row level security;
drop policy if exists ethanol_types_own on public.ethanol_types;
create policy ethanol_types_own on public.ethanol_types for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.ethanol_types from anon;

comment on table public.ethanol_types is
  'Ethanol types (0051): the user''s named ethanols and the last price paid per litre. Owner-only, written from the browser.';

-- The type's name on the batch (0051), written only through /api.
alter table public.batches
  add column if not exists ethanol_type text
  check (ethanol_type is null or char_length(btrim(ethanol_type)) between 1 and 60);

-- What a bought change cost in total (0051). The unit price is arithmetic
-- the API does (unitPrice in src/lib/calc/cost.ts); the history keeps the
-- older prices.
alter table public.inventory_movements
  add column if not exists price_paid numeric
  check (price_paid is null or (price_paid >= 0 and price_paid <= 10000000));
alter table public.supply_movements
  add column if not exists price_paid numeric
  check (price_paid is null or (price_paid >= 0 and price_paid <= 10000000));

-- What one supply costs, and whether it goes in every bottle (0051).
alter table public.supplies
  add column if not exists unit_cost numeric
  check (unit_cost is null or unit_cost >= 0);
alter table public.supplies
  add column if not exists per_bottle boolean not null default false;

-- move_stock() with p_price (0051): the 0044 body, storing what was paid.
-- The old signature is dropped so no overload is left behind; callers that
-- name their arguments (the APIs) are unaffected.
drop function if exists public.move_stock(uuid, uuid, text, numeric, uuid, uuid);
create or replace function public.move_stock(
  p_user uuid, p_fragrance uuid, p_kind text, p_grams numeric,
  p_batch uuid default null, p_id uuid default null, p_price numeric default null
) returns public.inventory
language plpgsql
set search_path = ''
as $$
declare
  inv public.inventory;
  before_g numeric;
  after_g numeric;
begin
  if p_kind not in ('bought', 'batch', 'lost', 'counted') or p_grams is null or p_grams < 0
     or (p_price is not null and (p_price < 0 or p_price > 10000000)) then
    raise exception 'move_stock: invalid kind, grams or price' using errcode = '22023';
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

  insert into public.inventory_movements (id, user_id, fragrance_id, kind, delta_g, stock_after_g, batch_id, price_paid)
  values (coalesce(p_id, gen_random_uuid()), p_user, p_fragrance, p_kind, after_g - before_g, after_g, p_batch, p_price);

  return inv;
end
$$;

revoke all on function public.move_stock(uuid, uuid, text, numeric, uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.move_stock(uuid, uuid, text, numeric, uuid, uuid, numeric) to service_role;

-- move_supply() with p_price (0051): the 0049 body, storing what was paid.
drop function if exists public.move_supply(uuid, uuid, text, numeric, uuid);
create or replace function public.move_supply(
  p_user uuid, p_supply uuid, p_kind text, p_amount numeric, p_id uuid default null, p_price numeric default null
) returns public.supplies
language plpgsql
set search_path = ''
as $$
declare
  s public.supplies;
  before_n numeric;
  after_n numeric;
begin
  if p_kind not in ('bought', 'used', 'counted') or p_amount is null or p_amount < 0 or p_amount > 10000000
     or (p_price is not null and (p_price < 0 or p_price > 10000000)) then
    raise exception 'move_supply: invalid kind, amount or price' using errcode = '22023';
  end if;
  select * into s from public.supplies where id = p_supply and user_id = p_user for update;
  if not found then return null; end if;
  if p_id is not null and exists (select 1 from public.supply_movements where id = p_id and user_id = p_user) then
    return s;
  end if;
  before_n := s.stock;
  after_n := case p_kind
    when 'counted' then p_amount
    when 'bought' then least(s.stock + p_amount, 10000000)
    else greatest(s.stock - p_amount, 0)
  end;
  update public.supplies set stock = after_n, updated_at = now() where id = p_supply returning * into s;
  insert into public.supply_movements (id, user_id, supply_id, kind, delta, stock_after, price_paid)
  values (coalesce(p_id, gen_random_uuid()), p_user, p_supply, p_kind, after_n - before_n, after_n, p_price);
  return s;
end
$$;
revoke all on function public.move_supply(uuid, uuid, text, numeric, uuid, numeric) from public, anon, authenticated;
grant execute on function public.move_supply(uuid, uuid, text, numeric, uuid, numeric) to service_role;
