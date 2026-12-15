-- Undo 0051. DESTRUCTIVE: drops the ethanol types, what was paid on every
-- stock movement, each supply's unit cost and per-bottle mark, and the
-- ethanol type recorded on batches. Deploy code that no longer reads them
-- first. move_stock/move_supply return to their 0044/0049 signatures.
drop function if exists public.move_stock(uuid, uuid, text, numeric, uuid, uuid, numeric);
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

drop function if exists public.move_supply(uuid, uuid, text, numeric, uuid, numeric);
create or replace function public.move_supply(
  p_user uuid, p_supply uuid, p_kind text, p_amount numeric, p_id uuid default null
) returns public.supplies
language plpgsql
set search_path = ''
as $$
declare
  s public.supplies;
  before_n numeric;
  after_n numeric;
begin
  if p_kind not in ('bought', 'used', 'counted') or p_amount is null or p_amount < 0 or p_amount > 10000000 then
    raise exception 'move_supply: invalid kind or amount' using errcode = '22023';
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
  insert into public.supply_movements (id, user_id, supply_id, kind, delta, stock_after)
  values (coalesce(p_id, gen_random_uuid()), p_user, p_supply, p_kind, after_n - before_n, after_n);
  return s;
end
$$;
revoke all on function public.move_supply(uuid, uuid, text, numeric, uuid) from public, anon, authenticated;
grant execute on function public.move_supply(uuid, uuid, text, numeric, uuid) to service_role;

alter table public.supplies drop column if exists per_bottle;
alter table public.supplies drop column if exists unit_cost;
alter table public.supply_movements drop column if exists price_paid;
alter table public.inventory_movements drop column if exists price_paid;
alter table public.batches drop column if exists ethanol_type;
drop table if exists public.ethanol_types;
drop function if exists public.ethanol_type_before_write();
