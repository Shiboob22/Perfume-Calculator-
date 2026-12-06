-- Batch yield (0047): empty by default, bounds 0 < yield_ml <= 100000, the
-- browser cannot change it around the API (0011).
-- Run against STAGING; always ends by raising, so nothing is kept.
do $$
declare
  a uuid := gen_random_uuid();
  bid uuid;
  ok boolean;
  checks int := 0;
begin
  insert into auth.users (id, email, aud, role) values (a, 'yd-' || a || '@example.test', 'authenticated', 'authenticated');
  insert into public.batches (user_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
  values (a, 'Yield test', 'woody', 25, 23.75, 25, 60.75, 75, 84.5, 100) returning id into bid;
  if (select yield_ml from public.batches where id = bid) is not null then raise exception 'BATCH_YIELD FAILED: default not empty'; end if; checks := checks + 1;
  update public.batches set yield_ml = 96.5 where id = bid; checks := checks + 1;
  update public.batches set yield_ml = null where id = bid; checks := checks + 1;
  ok := false; begin update public.batches set yield_ml = 0 where id = bid; exception when check_violation then ok := true; end;
  if not ok then raise exception 'BATCH_YIELD FAILED: zero accepted'; end if; checks := checks + 1;
  ok := false; begin update public.batches set yield_ml = 100001 where id = bid; exception when check_violation then ok := true; end;
  if not ok then raise exception 'BATCH_YIELD FAILED: over the bound accepted'; end if; checks := checks + 1;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('role', 'authenticated', true);
  ok := false; begin update public.batches set yield_ml = 90 where id = bid; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'BATCH_YIELD FAILED: the browser changed the yield around the API'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);
  raise exception 'BATCH_YIELD PASSED: % checks (rolled back, nothing kept)', checks;
end
$$;
