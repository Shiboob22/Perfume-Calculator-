-- move_stock() and inventory_movements (0044): stock maths, floor at 0,
-- idempotent movement id, history kept when a batch is deleted, and RLS.
-- Run on staging; it ends with "MOVE_STOCK PASSED …" and rolls back.
-- Passed on staging 2026-12-06 (17 checks).
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  f uuid; f2 uuid; bt uuid; mid uuid := gen_random_uuid();
  inv public.inventory;
  n int; s numeric; d numeric;
  checks int := 0; ok boolean;
begin
  insert into auth.users (id, email, aud, role)
  values (a, 'ms-a-' || a || '@example.test', 'authenticated', 'authenticated'),
         (b, 'ms-b-' || b || '@example.test', 'authenticated', 'authenticated');
  insert into public.fragrances (name, tier, source, status) values ('MS test ' || a, 'fresh', 'curated', 'approved') returning id into f;
  insert into public.fragrances (name, tier, source, status) values ('MS test2 ' || a, 'fresh', 'curated', 'approved') returning id into f2;
  insert into public.inventory (user_id, fragrance_id, stock_g) values (a, f, 100), (b, f, 50);
  insert into public.batches (user_id, fragrance_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
  values (a, f, 'A batch', 'fresh', 25, 23.75, 25, 60.75, 75, 84.5, 100) returning id into bt;

  inv := public.move_stock(a, f, 'bought', 10.5);
  if inv.stock_g <> 110.5 then raise exception 'FAIL bought: %', inv.stock_g; end if; checks := checks + 1;
  inv := public.move_stock(a, f, 'batch', 23.75, bt);
  if inv.stock_g <> 86.75 then raise exception 'FAIL batch: %', inv.stock_g; end if; checks := checks + 1;
  inv := public.move_stock(a, f, 'lost', 500, null, mid);
  if inv.stock_g <> 0 then raise exception 'FAIL lost floor: %', inv.stock_g; end if; checks := checks + 1;
  select delta_g into d from public.inventory_movements where id = mid;
  if d <> -86.75 then raise exception 'FAIL lost delta records what happened: %', d; end if; checks := checks + 1;
  inv := public.move_stock(a, f, 'bought', 999, null, mid);   -- same id again: no change
  if inv.stock_g <> 0 then raise exception 'FAIL repeat id changed stock: %', inv.stock_g; end if; checks := checks + 1;
  inv := public.move_stock(a, f, 'counted', 42);
  if inv.stock_g <> 42 then raise exception 'FAIL counted: %', inv.stock_g; end if; checks := checks + 1;
  select count(*), sum(delta_g) into n, d from public.inventory_movements where user_id = a;
  if n <> 4 or d <> -58 then raise exception 'FAIL history rows %, sum %', n, d; end if; checks := checks + 1;
  if (select count(*) from public.inventory_movements where user_id = a and batch_id = bt) <> 1 then raise exception 'FAIL batch link'; end if; checks := checks + 1;
  inv := public.move_stock(a, f2, 'bought', 5);               -- untracked oil
  if inv is not null and inv.fragrance_id is not null then raise exception 'FAIL untracked wrote'; end if; checks := checks + 1;
  if (select stock_g from public.inventory where user_id = b and fragrance_id = f) <> 50 then raise exception 'FAIL touched B'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_stock(a, f, 'stolen', 1); exception when sqlstate '22023' then ok := true; end;
  if not ok then raise exception 'FAIL bad kind accepted'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_stock(a, f, 'bought', -1); exception when sqlstate '22023' then ok := true; end;
  if not ok then raise exception 'FAIL negative grams accepted'; end if; checks := checks + 1;
  delete from public.batches where id = bt;                   -- history survives a deleted batch
  if (select count(*) from public.inventory_movements where user_id = a) <> 4 then raise exception 'FAIL batch delete removed history'; end if; checks := checks + 1;

  -- RLS: B reads none of A's rows, writes nothing, cannot call move_stock; anon reads nothing.
  perform public.move_stock(b, f, 'bought', 1);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.inventory_movements;
  if n <> 1 then raise exception 'FAIL B sees % rows, expected 1', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.inventory_movements (user_id, fragrance_id, kind, delta_g, stock_after_g) values (b, f, 'bought', 1, 1);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL B wrote history'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_stock(b, f, 'bought', 1000); exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL B ran move_stock'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.inventory_movements limit 1; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL anon reads history'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  raise exception 'MOVE_STOCK PASSED: % checks (rolled back)', checks;
end
$$;
