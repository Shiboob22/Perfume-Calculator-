-- move_supply(), supplies and supply_movements (0049): counts, floor at 0,
-- idempotent movement id, cascade on delete, RLS (owner reads, no writes).
-- Run on staging; it ends with "SUPPLIES PASSED …" and rolls back.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  sa uuid; sb uuid; mid uuid := gen_random_uuid();
  s public.supplies;
  n int; d numeric;
  checks int := 0; ok boolean;
begin
  insert into auth.users (id, email, aud, role)
  values (a, 'sp-a-' || a || '@example.test', 'authenticated', 'authenticated'),
         (b, 'sp-b-' || b || '@example.test', 'authenticated', 'authenticated');
  insert into public.supplies (user_id, name, unit, stock, warn_below) values (a, '30 mL bottle', 'pcs', 10, 5) returning id into sa;
  insert into public.supplies (user_id, name, unit) values (b, 'Gold cap', 'pcs') returning id into sb;

  s := public.move_supply(a, sa, 'bought', 20);
  if s.stock <> 30 then raise exception 'FAIL bought: %', s.stock; end if; checks := checks + 1;
  s := public.move_supply(a, sa, 'used', 500, mid);
  if s.stock <> 0 then raise exception 'FAIL used floor: %', s.stock; end if; checks := checks + 1;
  select delta into d from public.supply_movements where id = mid;
  if d <> -30 then raise exception 'FAIL delta: %', d; end if; checks := checks + 1;
  s := public.move_supply(a, sa, 'used', 1, mid);
  select count(*) into n from public.supply_movements where supply_id = sa;
  if n <> 2 then raise exception 'FAIL same id applied twice: %', n; end if; checks := checks + 1;
  s := public.move_supply(a, sa, 'counted', 12.5);
  if s.stock <> 12.5 then raise exception 'FAIL counted: %', s.stock; end if; checks := checks + 1;
  s := public.move_supply(a, sb, 'bought', 5);
  if s.id is not null then raise exception 'FAIL moved another user''s supply'; end if; checks := checks + 1;
  begin
    perform public.move_supply(a, sa, 'batch', 1);
    raise exception 'FAIL bad kind accepted';
  exception when sqlstate '22023' then checks := checks + 1;
  end;
  begin
    insert into public.supplies (user_id, name, unit) values (a, '   ', 'pcs');
    raise exception 'FAIL blank name accepted';
  exception when check_violation then checks := checks + 1;
  end;

  -- RLS: b sees only b's rows and cannot write or call move_supply.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.supplies;
  if n <> 1 then raise exception 'FAIL b sees % supplies', n; end if; checks := checks + 1;
  select count(*) into n from public.supply_movements;
  if n <> 0 then raise exception 'FAIL b sees % movements', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.supplies (user_id, name) values (b, 'x'); exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL authenticated insert'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_supply(b, sb, 'bought', 1); exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL authenticated move_supply'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin select count(*) into n from public.supplies; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'FAIL anon read'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  delete from public.supplies where id = sa;
  select count(*) into n from public.supply_movements where supply_id = sa;
  if n <> 0 then raise exception 'FAIL history not removed with the supply: %', n; end if; checks := checks + 1;

  raise exception 'SUPPLIES PASSED: % checks (rolled back)', checks;
end $$;
