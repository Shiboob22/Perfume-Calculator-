-- Ethanol types and easy pricing (0051): owner-only through RLS, the name
-- trimmed and unique per user, the 50 cap, the owner and created date kept
-- on update, cascade on account delete, checks on the new columns, and
-- move_stock/move_supply with a price applied once per movement id.
-- Run against STAGING; always ends by raising, so nothing is kept.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  f uuid;
  sid uuid;
  mid uuid := gen_random_uuid();
  smid uuid := gen_random_uuid();
  eid uuid;
  n int;
  p numeric;
  checks int := 0;
  ok boolean;
  kept timestamptz;
begin
  insert into auth.users (id, email, aud, role)
  values (a, 'et-a-' || a || '@example.test', 'authenticated', 'authenticated'),
         (b, 'et-b-' || b || '@example.test', 'authenticated', 'authenticated');
  insert into public.fragrances (name, tier, source, status) values ('ET test ' || a, 'fresh', 'curated', 'approved') returning id into f;
  insert into public.inventory (user_id, fragrance_id, stock_g) values (b, f, 0);
  insert into public.supplies (user_id, name, unit, stock) values (b, 'ET bottle', 'pcs', 0) returning id into sid;

  -- move_stock with a price: twice under one id is applied and priced once.
  perform public.move_stock(b, f, 'bought', 10, null, mid, 240);
  perform public.move_stock(b, f, 'bought', 10, null, mid, 240);
  select count(*), max(price_paid) into n, p from public.inventory_movements where id = mid;
  if n <> 1 then raise exception 'ETHANOL_TYPES FAILED: priced move written % times', n; end if; checks := checks + 1;
  if (select stock_g from public.inventory where user_id = b and fragrance_id = f) <> 10 then raise exception 'ETHANOL_TYPES FAILED: priced move applied twice'; end if; checks := checks + 1;
  if (select price_paid from public.inventory_movements where id = mid) <> 240 then raise exception 'ETHANOL_TYPES FAILED: price not kept'; end if; checks := checks + 1;
  perform public.move_stock(b, f, 'bought', 5);   -- no price: still works, price stays null
  if (select count(*) from public.inventory_movements where user_id = b and price_paid is null) <> 1 then raise exception 'ETHANOL_TYPES FAILED: unpriced move'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_stock(b, f, 'bought', 1, null, null, -1);
  exception when sqlstate '22023' then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: negative price accepted'; end if; checks := checks + 1;

  -- move_supply likewise.
  perform public.move_supply(b, sid, 'bought', 50, smid, 120);
  perform public.move_supply(b, sid, 'bought', 50, smid, 120);
  if (select stock from public.supplies where id = sid) <> 50 then raise exception 'ETHANOL_TYPES FAILED: supply move applied twice'; end if; checks := checks + 1;
  if (select price_paid from public.supply_movements where id = smid) <> 120 then raise exception 'ETHANOL_TYPES FAILED: supply price not kept'; end if; checks := checks + 1;

  -- Checks on the new columns.
  ok := false;
  begin insert into public.batches (user_id, fragrance_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml, ethanol_type)
  values (b, f, 'ET batch', 'fresh', 25, 23.75, 25, 60.75, 75, 84.5, 100, repeat('x', 61));
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: long ethanol_type accepted'; end if; checks := checks + 1;
  ok := false;
  begin update public.supplies set unit_cost = -1 where id = sid;
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: negative unit_cost accepted'; end if; checks := checks + 1;
  if (select per_bottle from public.supplies where id = sid) is distinct from false then raise exception 'ETHANOL_TYPES FAILED: per_bottle default'; end if; checks := checks + 1;

  -- A writes a type as itself; the name is trimmed for storage.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('role', 'authenticated', true);
  insert into public.ethanol_types (name, price_per_l) values ('  Supplier A 96%  ', 180) returning id into eid;
  select count(*) into n from public.ethanol_types where id = eid and name = 'Supplier A 96%' and user_id = a;
  if n <> 1 then raise exception 'ETHANOL_TYPES FAILED: name not trimmed'; end if; checks := checks + 1;
  select created_at into kept from public.ethanol_types where id = eid;
  update public.ethanol_types set name = 'Supplier A 96%', price_per_l = 190, user_id = b, created_at = '2000-01-01'
   where id = eid;
  select count(*) into n from public.ethanol_types where id = eid and user_id = a and created_at = kept and price_per_l = 190;
  if n <> 1 then raise exception 'ETHANOL_TYPES FAILED: update moved the owner or created date'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.ethanol_types (name) values ('supplier a 96%');
  exception when unique_violation then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: duplicate name accepted'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.ethanol_types (name) values ('   ');
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: blank name accepted'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.ethanol_types (name, price_per_l) values ('Too dear', 1000001);
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: price over the cap accepted'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.ethanol_types (user_id, name) values (b, 'Forged');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: A wrote a type as B'; end if; checks := checks + 1;

  -- B sees, edits and deletes none of A's.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  select count(*) into n from public.ethanol_types;
  if n <> 0 then raise exception 'ETHANOL_TYPES FAILED: B sees % of A''s types', n; end if; checks := checks + 1;
  update public.ethanol_types set name = 'B was here' where id = eid;
  delete from public.ethanol_types where id = eid;
  perform set_config('role', 'none', true);
  select count(*) into n from public.ethanol_types where id = eid and name = 'Supplier A 96%';
  if n <> 1 then raise exception 'ETHANOL_TYPES FAILED: B changed or deleted A''s type'; end if; checks := checks + 1;

  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.ethanol_types limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: anon can read types'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- The 50 cap (1 already there, 49 more fits, the 51st is refused).
  insert into public.ethanol_types (user_id, name) select a, 'Type ' || g from generate_series(2, 50) g;
  ok := false;
  begin insert into public.ethanol_types (user_id, name) values (a, 'One too many');
  exception when program_limit_exceeded then ok := true; end;
  if not ok then raise exception 'ETHANOL_TYPES FAILED: type 51 was saved'; end if; checks := checks + 1;

  -- Deleting the account takes the types.
  delete from auth.users where id = a;
  select count(*) into n from public.ethanol_types where user_id = a;
  if n <> 0 then raise exception 'ETHANOL_TYPES FAILED: % types outlived the account', n; end if; checks := checks + 1;

  raise exception 'ETHANOL_TYPES PASSED: % checks (rolled back, nothing kept)', checks;
end
$$;
