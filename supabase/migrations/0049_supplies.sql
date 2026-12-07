-- 0049 · Supplies as stock (owner's go-ahead 2026-12-07, V2 audit P2 row
-- "Bottles, caps, labels, packaging, alcohol as stock"). Pro (inventory),
-- like oils. Each item has a name, a unit (pieces, mL, g), what is on hand
-- and an optional warning level; every change is one supply_movements row
-- written by move_supply() in the same transaction (the 0044 pattern).
-- Manual only: nothing is deducted automatically. Owner SELECT only; writes go
-- through /api/inventory?resource=supplies (service role). Additive.
-- Down: 0049_supplies.down.sql.

create table if not exists public.supplies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  unit text not null default 'pcs' check (unit in ('pcs', 'ml', 'g')),
  stock numeric not null default 0 check (stock >= 0 and stock <= 10000000),
  warn_below numeric check (warn_below is null or (warn_below >= 0 and warn_below <= 10000000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists supplies_user on public.supplies (user_id, name);

create table if not exists public.supply_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  supply_id uuid not null references public.supplies (id) on delete cascade,
  kind text not null check (kind in ('bought', 'used', 'counted')),
  delta numeric not null,
  stock_after numeric not null check (stock_after >= 0),
  created_at timestamptz not null default now()
);
create index if not exists supply_movements_item_time on public.supply_movements (user_id, supply_id, created_at desc);

alter table public.supplies enable row level security;
alter table public.supply_movements enable row level security;
drop policy if exists supplies_read_own on public.supplies;
create policy supplies_read_own on public.supplies for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists supply_movements_read_own on public.supply_movements;
create policy supply_movements_read_own on public.supply_movements for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.supplies, public.supply_movements from anon, authenticated;
revoke all on public.supplies, public.supply_movements from anon;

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
