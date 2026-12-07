-- 0050 checks. Run on staging; everything is rolled back.
do $$
declare u uuid; b uuid; n int := 0;
begin
  select user_id, id into u, b from public.batches order by created_at limit 1;
  if b is null then raise exception 'needs one batch'; end if;

  -- 1. a note with only sensory fields
  insert into public.batch_checkins (id, batch_id, user_id, day, opening, projection, longevity)
    values (gen_random_uuid(), b, u, 3, 'Bright bergamot', 'moderate', 'h4to8');
  n := n + 1;
  -- 2. all six
  insert into public.batch_checkins (id, batch_id, user_id, day, opening, heart, drydown, projection, sillage, longevity)
    values (gen_random_uuid(), b, u, 4, 'a', 'b', 'c', 'soft', 'strong', 'over12');
  n := n + 1;
  -- 3–6. refused values
  begin insert into public.batch_checkins (id, batch_id, user_id, day, projection) values (gen_random_uuid(), b, u, 5, 'loud');
    raise exception 'FAIL projection'; exception when check_violation then n := n + 1; end;
  begin insert into public.batch_checkins (id, batch_id, user_id, day, longevity) values (gen_random_uuid(), b, u, 5, '3h');
    raise exception 'FAIL longevity'; exception when check_violation then n := n + 1; end;
  begin insert into public.batch_checkins (id, batch_id, user_id, day, heart) values (gen_random_uuid(), b, u, 5, repeat('x', 121));
    raise exception 'FAIL heart length'; exception when check_violation then n := n + 1; end;
  begin insert into public.batch_checkins (id, batch_id, user_id, day) values (gen_random_uuid(), b, u, 5);
    raise exception 'FAIL empty'; exception when check_violation then n := n + 1; end;
  -- 7. a skip with a sensory field is refused
  begin insert into public.batch_checkins (id, batch_id, user_id, day, scheduled_day, skipped, sillage) values (gen_random_uuid(), b, u, 700, 700, true, 'soft');
    raise exception 'FAIL skip'; exception when check_violation then n := n + 1; end;
  -- 8. a plain skip still works
  insert into public.batch_checkins (id, batch_id, user_id, day, scheduled_day, skipped) values (gen_random_uuid(), b, u, 701, 701, true);
  n := n + 1;
  raise exception 'CHECKIN SENSORY PASSED: % checks (rolled back)', n;
end $$;
