-- Batch states (0046): default resting, the date goes with ready / set_aside,
-- unknown states refused, the browser cannot change a state (0011).
-- Run against STAGING; always ends by raising, so nothing is kept.
do $$
declare
  a uuid := gen_random_uuid();
  bid uuid;
  ok boolean;
  checks int := 0;
begin
  insert into auth.users (id, email, aud, role) values (a, 'st-' || a || '@example.test', 'authenticated', 'authenticated');
  insert into public.batches (user_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
  values (a, 'State test', 'woody', 25, 23.75, 25, 60.75, 75, 84.5, 100) returning id into bid;
  if (select state from public.batches where id = bid) <> 'resting' then raise exception 'BATCH_STATES FAILED: default not resting'; end if; checks := checks + 1;
  update public.batches set state = 'ready', state_at = now() where id = bid; checks := checks + 1;
  update public.batches set state = 'set_aside', state_at = now() where id = bid; checks := checks + 1;
  update public.batches set state = 'resting', state_at = null where id = bid; checks := checks + 1;
  ok := false; begin update public.batches set state = 'ready' where id = bid; exception when check_violation then ok := true; end;
  if not ok then raise exception 'BATCH_STATES FAILED: ready without a date'; end if; checks := checks + 1;
  ok := false; begin update public.batches set state = 'bottled', state_at = now() where id = bid; exception when check_violation then ok := true; end;
  if not ok then raise exception 'BATCH_STATES FAILED: unknown state'; end if; checks := checks + 1;
  ok := false; begin update public.batches set state_at = now() where id = bid; exception when check_violation then ok := true; end;
  if not ok then raise exception 'BATCH_STATES FAILED: resting with a date'; end if; checks := checks + 1;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('role', 'authenticated', true);
  ok := false; begin update public.batches set state = 'ready', state_at = now() where id = bid; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'BATCH_STATES FAILED: the browser changed a state around the API'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);
  raise exception 'BATCH_STATES PASSED: % checks (rolled back, nothing kept)', checks;
end
$$;
