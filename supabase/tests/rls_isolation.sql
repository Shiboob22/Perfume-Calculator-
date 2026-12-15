-- =====================================================================
-- RLS isolation test: a second account can't see or touch the first
-- account's data. Run against STAGING (never production):
--   the Supabase MCP `execute_sql`, or psql -f supabase/tests/rls_isolation.sql
--
-- It creates two throwaway users (A, B) with rows of their own, then acts
-- as each one exactly as PostgREST does for a signed-in request: role
-- `authenticated` plus the JWT claims auth.uid() reads. Every check that
-- fails raises "RLS_ISOLATION FAILED: …". The block always ends by raising
-- "RLS_ISOLATION PASSED …", so the whole transaction rolls back and
-- nothing it created is left behind.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();  -- a user with no rows anywhere
  f_shared uuid;      -- an approved catalog row
  f_a_pending uuid;   -- a row user A added (pending)
  batch_a uuid;
  batch_b uuid;
  r_a uuid;           -- a recipe and version of user A (0023)
  rv_a uuid;
  r_b uuid;
  wb_a uuid;          -- a Wardrobe bottle of user A (0024)
  wb_b uuid;
  wb_wish uuid;
  slug_a text := 'a-indexed-' || substr(md5(random()::text), 1, 6);
  slug_b text := 'b-unlisted-' || substr(md5(random()::text), 1, 6);
  n int;
  checks int := 0;
  ok boolean;

begin
  -- ---------------------------------------------------------- fixtures
  insert into auth.users (id, email, aud, role)
  values (a, 'rls-a-' || a || '@example.test', 'authenticated', 'authenticated'),
         (b, 'rls-b-' || b || '@example.test', 'authenticated', 'authenticated'),
         (c, 'rls-c-' || c || '@example.test', 'authenticated', 'authenticated');

  insert into public.fragrances (name, tier, source, status, added_by)
  values ('RLS test shared ' || a, 'fresh', 'curated', 'approved', null)
  returning id into f_shared;
  insert into public.fragrances (name, tier, source, status, added_by)
  values ('RLS test A private ' || a, 'woody', 'custom', 'pending', a)
  returning id into f_a_pending;

  insert into public.batches (user_id, fragrance_id, fragrance_name, tier, concentration_pct,
                              oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
  values (a, f_shared, 'A batch', 'fresh', 25, 23.75, 25, 60.75, 75, 84.5, 100),
         (b, f_shared, 'B batch', 'fresh', 20, 19, 20, 64.8, 80, 83.8, 100);
  insert into public.inventory (user_id, fragrance_id, stock_g) values (a, f_shared, 100), (b, f_shared, 50);
  insert into public.fragrance_notes (user_id, fragrance_id, notes, measured_density) values (a, f_shared, 'A secret', 0.97), (b, f_shared, 'B note', null);
  insert into public.calc_presets (user_id, name, amount, unit, concentration_pct) values (a, 'A usual', 50, 'ml', 25);
  insert into public.profiles (user_id, locale, default_unit) values (a, 'ar', 'g');
  insert into public.pro_waitlist (user_id, locale) values (a, 'ar');
  insert into public.billing_events (provider, event_id, payload) values ('test', 'evt_' || a, '{}');
  insert into public.user_plans (user_id, plan_id) values (a, 'pro');
  insert into public.rate_limits (key, window_start, hits) values ('test:' || a, now(), 1);
  select id into batch_a from public.batches where user_id = a;
  select id into batch_b from public.batches where user_id = b;
  insert into public.recipes (user_id, name, family) values (a, 'A secret blend', 'woody') returning id into r_a;
  insert into public.recipe_versions (recipe_id, user_id, amount, unit, concentration_pct) values (r_a, a, 100, 'ml', 25) returning id into rv_a;
  update public.batches set recipe_version_id = rv_a where id = batch_a;
  insert into public.wardrobe_bottles (user_id, name, status) values (a, 'A bottle', 'owned') returning id into wb_a;
  insert into public.wear_log (user_id, bottle_id, occasion) values (a, wb_a, 'date');
  insert into public.batch_checkins (id, batch_id, user_id, day, scheduled_day, note, rating)
  values (gen_random_uuid(), batch_a, a, 1, 1, 'A day one', 3);
  -- A check-in can't belong to somebody else's batch (0012's composite key).
  ok := false;
  begin
    insert into public.batch_checkins (id, batch_id, user_id, day, note) values (gen_random_uuid(), batch_b, a, 2, 'cross');
  exception when foreign_key_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a check-in was attached to another user''s batch'; end if; checks := checks + 1;
  insert into public.shared_recipes (batch_id, user_id, slug, fragrance_name, tier, concentration_pct, total_ml, total_g, oil_g, ethanol_g, public_note, note_lang)
  values (batch_a, a, slug_a, 'A batch', 'fresh', 25, 100, 84.5, 23.75, 60.75, 'A public note long enough to be indexed by search engines.', 'en'),
         (batch_b, b, slug_b, 'B batch', 'fresh', 20, 100, 83.8, 19, 64.8, null, null);

  -- ------------------------------------------------------ act as user B
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);

  -- Reads: only B's own rows.
  select count(*) into n from public.batches where user_id = a;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % of A''s batches', n; end if; checks := checks + 1;
  select count(*) into n from public.batches;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % batches, expected 1', n; end if; checks := checks + 1;
  select count(*) into n from public.inventory where user_id = a;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s inventory'; end if; checks := checks + 1;
  select count(*) into n from public.fragrance_notes where user_id = a;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s notes'; end if; checks := checks + 1;
  select count(*) into n from public.fragrances where id = f_a_pending;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s pending fragrance'; end if; checks := checks + 1;
  select count(*) into n from public.calc_presets;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s presets'; end if; checks := checks + 1;
  update public.calc_presets set name = 'tampered'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B edited A''s presets'; end if; checks := checks + 1;
  ok := false;
  begin
    insert into public.calc_presets (user_id, name, amount, unit, concentration_pct) values (a, 'forged', 10, 'ml', 20);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a preset as A'; end if; checks := checks + 1;
  select count(*) into n from public.profiles;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s profile'; end if; checks := checks + 1;
  select count(*) into n from public.pro_waitlist;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s waitlist entry'; end if; checks := checks + 1;
  ok := false;
  begin perform 1 from public.billing_events limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a user can read billing events'; end if; checks := checks + 1;
  -- Forge rows for a user with no row of their own yet, so only the WITH
  -- CHECK policy (not a duplicate key) can refuse them.
  ok := false;
  begin
    insert into public.pro_waitlist (user_id) values (c);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B joined the waitlist as someone else'; end if; checks := checks + 1;
  ok := false;
  begin
    insert into public.profiles (user_id, locale) values (c, 'en');
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B created someone else''s profile'; end if; checks := checks + 1;
  update public.profiles set locale = 'en' where user_id = a; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B edited A''s profile'; end if; checks := checks + 1;
  insert into public.pro_waitlist (locale) values ('en');
  select count(*) into n from public.pro_waitlist;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B could not join the waitlist itself'; end if; checks := checks + 1;
  select count(*) into n from public.fragrances where id = f_shared;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B can''t read the shared catalog'; end if; checks := checks + 1;

  -- Plans, admins and rate limits (0001, 0003, 0010): nobody grants
  -- themselves Pro or admin, or resets their own rate limit.
  select count(*) into n from public.user_plans;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % plan rows of other users', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.user_plans (user_id, plan_id) values (b, 'pro');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B gave itself Pro'; end if; checks := checks + 1;
  ok := false;
  begin update public.user_plans set plan_id = 'free' where user_id = a; get diagnostics n = row_count; ok := n = 0;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed A''s plan'; end if; checks := checks + 1;
  ok := false;
  begin update public.plans set features = array['inventory'] where id = 'free'; get diagnostics n = row_count; ok := n = 0;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed what a plan includes'; end if; checks := checks + 1;
  select count(*) into n from public.plans where id in ('free', 'pro');
  if n <> 2 then raise exception 'RLS_ISOLATION FAILED: B can''t read the plans'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.admins (user_id) values (b);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B made itself an admin'; end if; checks := checks + 1;
  ok := false;
  begin perform 1 from public.admins limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a user can list the admins'; end if; checks := checks + 1;
  ok := false;
  begin delete from public.rate_limits;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a user can clear the rate limits'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.billing_events (provider, event_id, payload) values ('test', 'forged_' || b, '{}');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a user can forge a billing event'; end if; checks := checks + 1;

  -- Check-ins and shared recipes (0012, 0013): own rows only, written
  -- only through /api, public recipes only through the slug functions.
  select count(*) into n from public.batch_checkins;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % of A''s check-ins', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.batch_checkins (id, batch_id, user_id, day, note) values (gen_random_uuid(), batch_b, b, 1, 'direct');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a check-in around the API'; end if; checks := checks + 1;
  select count(*) into n from public.shared_recipes;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % shared recipe rows, expected its own 1', n; end if; checks := checks + 1;
  ok := false;
  begin update public.shared_recipes set published = true where batch_id = batch_b;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed a shared recipe around the API'; end if; checks := checks + 1;
  select count(*) into n from public.recipe_by_slug(slug_a);
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: a signed-in user can''t open a published recipe'; end if; checks := checks + 1;

  -- Batches and inventory are written only through /api (0011): users
  -- can't write them directly at all, not even their own rows.
  ok := false;
  begin update public.batches set notes = 'tampered' where user_id = a;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could update batches directly'; end if; checks := checks + 1;
  ok := false;
  begin delete from public.batches where user_id = a;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could delete batches directly'; end if; checks := checks + 1;
  ok := false;
  begin update public.inventory set stock_g = 0 where user_id = a;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could change stock directly'; end if; checks := checks + 1;
  ok := false;
  begin
    insert into public.batches (user_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
    values (b, 'over the cap', 'fresh', 20, 1, 1, 1, 1, 2, 2);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B logged its own batch around the API (cap bypass)'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.inventory (user_id, fragrance_id, stock_g) values (b, f_a_pending, 1);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote its own inventory around the API (Pro gate bypass)'; end if; checks := checks + 1;

  -- Updates and deletes on A's rows touch nothing.
  delete from public.fragrance_notes where user_id = a; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B deleted A''s notes'; end if; checks := checks + 1;
  update public.fragrances set tier = 'oriental' where id = f_shared; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B edited an approved catalog row'; end if; checks := checks + 1;
  update public.fragrances set tier = 'oriental' where id = f_a_pending; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B edited A''s pending fragrance'; end if; checks := checks + 1;

  -- Inserts pretending to be A are refused.
  ok := false;
  begin
    insert into public.batches (user_id, fragrance_name, tier, concentration_pct, oil_g, oil_ml, ethanol_g, ethanol_ml, total_g, total_ml)
    values (a, 'forged', 'fresh', 20, 1, 1, 1, 1, 2, 2);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B inserted a batch as A'; end if; checks := checks + 1;

  ok := false;
  begin
    insert into public.inventory (user_id, fragrance_id, stock_g) values (a, f_a_pending, 1);
  exception when insufficient_privilege or unique_violation then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B inserted inventory as A'; end if; checks := checks + 1;

  ok := false;
  begin
    insert into public.fragrances (name, tier, status, added_by) values ('forged approved ' || b, 'fresh', 'approved', b);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a pre-approved catalog row'; end if; checks := checks + 1;

  ok := false;
  begin
    insert into public.fragrances (name, tier, added_by) values ('forged owner ' || b, 'fresh', a);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a catalog row owned by A'; end if; checks := checks + 1;

  -- Deleting from the catalog is not a right users have at all.
  ok := false;
  begin
    delete from public.fragrances where id = f_shared;
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could delete from the catalog'; end if; checks := checks + 1;

  -- restock_inventory takes any user id: the browser may not call it.
  ok := false;
  begin
    perform public.restock_inventory(a, f_shared, 5);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could call restock_inventory'; end if; checks := checks + 1;

  -- What B may do: add its own pending row, and reuse an existing name.
  insert into public.fragrances (name, tier) values ('RLS test B own ' || b, 'floral');
  select count(*) into n from public.fragrances where name = 'RLS test B own ' || b and added_by = b and status = 'pending';
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B''s own row not added as pending'; end if; checks := checks + 1;
  select count(*) into n from public.ensure_fragrance('RLS test shared ' || a, 'fresh') e where e.id = f_shared;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: ensure_fragrance did not reuse the existing row'; end if; checks := checks + 1;
  perform public.ensure_fragrance('RLS test B new ' || b, 'gourmand');
  select count(*) into n from public.fragrances where name = 'RLS test B new ' || b and added_by = b and status = 'pending';
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: ensure_fragrance did not add B''s own pending row'; end if; checks := checks + 1;
  select count(*) into n from public.add_fragrance_photo(f_shared, 'https://example.test/bottle.jpg');
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: add_fragrance_photo did not fill an empty photo'; end if; checks := checks + 1;
  select count(*) into n from public.add_fragrance_photo(f_shared, 'https://example.test/other.jpg');
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: add_fragrance_photo replaced an existing photo'; end if; checks := checks + 1;
  select count(*) into n from public.add_fragrance_photo(f_a_pending, 'https://example.test/a.jpg');
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B added a photo to A''s private row'; end if; checks := checks + 1;

  -- Saved recipes (0023): owner-only; versions are history (no edits).
  select count(*) into n from public.recipes;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s recipes'; end if; checks := checks + 1;
  select count(*) into n from public.recipe_versions;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s recipe versions'; end if; checks := checks + 1;
  update public.recipes set name = 'tampered'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B renamed A''s recipe'; end if; checks := checks + 1;
  delete from public.recipes; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B deleted A''s recipe'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.recipes (user_id, name) values (a, 'forged');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a recipe as A'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.recipe_versions (recipe_id, amount, unit, concentration_pct) values (r_a, 10, 'ml', 20);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a version to A''s recipe'; end if; checks := checks + 1;
  ok := false;
  begin update public.recipe_versions set amount = 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a recipe version can be edited'; end if; checks := checks + 1;
  -- B's own recipe: the trigger numbers versions 1, 2, and stops a 51st recipe.
  insert into public.recipes (name) values ('B blend') returning id into r_b;
  insert into public.recipe_versions (recipe_id, amount, unit, concentration_pct) values (r_b, 50, 'ml', 20);
  insert into public.recipe_versions (recipe_id, amount, unit, concentration_pct) values (r_b, 50, 'ml', 22);
  select max(version) into n from public.recipe_versions where recipe_id = r_b;
  if n <> 2 then raise exception 'RLS_ISOLATION FAILED: versions numbered up to %, expected 2', n; end if; checks := checks + 1;
  for i in 1..49 loop insert into public.recipes (name) values ('B bulk ' || i); end loop;
  ok := false;
  begin insert into public.recipes (name) values ('one too many');
  exception when program_limit_exceeded then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a 51st recipe was accepted'; end if; checks := checks + 1;
  if has_table_privilege('anon', 'public.recipes', 'select') or has_table_privilege('anon', 'public.recipe_versions', 'select') then
    raise exception 'RLS_ISOLATION FAILED: anon can read recipes';
  end if; checks := checks + 1;

  -- The Wardrobe (0024): owner-only, a wear row only on one's own bottle,
  -- nothing worn from the wish list, caps and value checks, cascade on delete.
  select count(*) into n from public.wardrobe_bottles;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s bottles'; end if; checks := checks + 1;
  select count(*) into n from public.wear_log;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s wear log'; end if; checks := checks + 1;
  update public.wardrobe_bottles set name = 'tampered'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B renamed A''s bottle'; end if; checks := checks + 1;
  delete from public.wardrobe_bottles; get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B deleted A''s bottle'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.wardrobe_bottles (user_id, name) values (a, 'forged');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added a bottle as A'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.wear_log (bottle_id, occasion) values (wb_a, 'date');
  exception when foreign_key_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wore A''s bottle'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.wear_log (user_id, bottle_id) values (a, wb_a);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B logged a wearing as A'; end if; checks := checks + 1;
  insert into public.wardrobe_bottles (name, status) values ('B bottle', 'owned') returning id into wb_b;
  insert into public.wardrobe_bottles (name, status) values ('B wish', 'wishlist') returning id into wb_wish;
  ok := false;
  begin insert into public.wear_log (bottle_id) values (wb_wish);
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a wish-list bottle was worn'; end if; checks := checks + 1;
  insert into public.wear_log (bottle_id, occasion, time_of_day, temp_c, sprays) values (wb_b, 'professional', 'morning', 31, 2);
  select count(*) into n from public.wear_log;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % wear rows, expected its own 1', n; end if; checks := checks + 1;
  ok := false;
  begin update public.wardrobe_bottles set fill_pct = 101 where id = wb_b;
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a fill level over 100 was accepted'; end if; checks := checks + 1;
  ok := false;
  begin update public.wardrobe_bottles set clusters = array['bogus'] where id = wb_b;
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: an unknown cluster was accepted'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.wear_log (bottle_id, sprays) values (wb_b, 51);
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: 51 sprays was accepted'; end if; checks := checks + 1;
  for i in 1..298 loop insert into public.wardrobe_bottles (name) values ('B bulk ' || i); end loop;
  ok := false;
  begin insert into public.wardrobe_bottles (name) values ('one too many');
  exception when program_limit_exceeded then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: a 301st bottle was accepted'; end if; checks := checks + 1;
  delete from public.wardrobe_bottles where id = wb_b;
  select count(*) into n from public.wear_log;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: deleting a bottle kept its wear log'; end if; checks := checks + 1;
  if has_table_privilege('anon', 'public.wardrobe_bottles', 'select') or has_table_privilege('anon', 'public.wear_log', 'select') then
    raise exception 'RLS_ISOLATION FAILED: anon can read the Wardrobe';
  end if; checks := checks + 1;

  -- ------------------------------------------------------ act as user A
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  select count(*) into n from public.batches;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: A sees % batches, expected its own 1', n; end if; checks := checks + 1;
  select count(*) into n from public.batches where notes = 'tampered';
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: A''s batch was changed by B'; end if; checks := checks + 1;
  select stock_g::int into n from public.inventory where fragrance_id = f_shared;
  if n <> 100 then raise exception 'RLS_ISOLATION FAILED: A''s stock is %, expected 100', n; end if; checks := checks + 1;
  select count(*) into n from public.fragrances where id = f_a_pending;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: A can''t see its own pending row'; end if; checks := checks + 1;

  -- ------------------------------------------------------------ as anon
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.batches limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can query batches'; end if; checks := checks + 1;
  ok := false;
  begin perform 1 from public.fragrances limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can query the catalog table directly'; end if; checks := checks + 1;

  ok := false;
  begin perform 1 from public.shared_recipes limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can list shared recipes'; end if; checks := checks + 1;
  ok := false;
  begin perform 1 from public.batch_checkins limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can query check-ins'; end if; checks := checks + 1;
  select count(*) into n from public.recipe_by_slug(slug_a);
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: anon can''t open a published recipe'; end if; checks := checks + 1;
  select count(*) into n from public.recipe_by_slug(slug_b);
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: an unlisted recipe doesn''t open by its link'; end if; checks := checks + 1;
  select count(*) into n from public.recipe_sitemap() s where s.slug in (slug_a, slug_b);
  if n <> 1 or not exists (select 1 from public.recipe_sitemap() s where s.slug = slug_a) then
    raise exception 'RLS_ISOLATION FAILED: the sitemap lists % of the 2 test recipes, expected only the indexed one', n;
  end if; checks := checks + 1;
  -- The public recipe shape carries no cost, price, supplier, private
  -- note or owner, whatever the table gains later.
  if exists (select 1 from pg_proc where proname in ('recipe_by_slug', 'recipe_sitemap')
             and pg_get_function_result(oid) ~* '(cost|price|oil_type|blended_by|user_id|batch_id|[^_]notes)') then
    raise exception 'RLS_ISOLATION FAILED: a public recipe function returns a private field';
  end if; checks := checks + 1;

  -- Unshared: the link stops working.
  perform set_config('role', 'none', true);
  update public.shared_recipes set published = false where batch_id = batch_b;
  perform set_config('role', 'anon', true);
  select count(*) into n from public.recipe_by_slug(slug_b);
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: an unshared recipe still opens'; end if; checks := checks + 1;

  -- A later CREATE OR REPLACE must not drop the pinned search_path (0014, 0021).
  if not exists (select 1 from pg_proc where proname = 'restock_inventory' and proconfig::text ~ 'search_path') then
    raise exception 'RLS_ISOLATION FAILED: restock_inventory has no pinned search_path';
  end if; checks := checks + 1;

  -- The rate limiter is the service role's alone (0010): a signed-in user
  -- calling it directly could burn another user's key.
  if has_function_privilege('authenticated', 'public.hit_rate_limit(text, integer, integer)', 'execute')
     or has_function_privilege('anon', 'public.hit_rate_limit(text, integer, integer)', 'execute') then
    raise exception 'RLS_ISOLATION FAILED: hit_rate_limit is callable by a user role';
  end if; checks := checks + 1;

  -- Seller costs (0022): the table refuses negative money and a lowercase currency.
  -- (As the table owner: users can't update batches directly, see 0011.)
  perform set_config('role', 'none', true);
  begin
    update public.batches set sale_price = -1 where id = batch_a;
    raise exception 'RLS_ISOLATION FAILED: a negative sale price was accepted';
  exception when check_violation then null;
  end; checks := checks + 1;
  begin
    update public.batches set currency = 'sar' where id = batch_a;
    raise exception 'RLS_ISOLATION FAILED: a lowercase currency was accepted';
  exception when check_violation then null;
  end; checks := checks + 1;

  -- The Shop (0030): anyone may read the active products; orders and their
  -- items are the service role's alone, and nobody can write products.
  perform set_config('role', 'none', true);
  insert into public.shop_products (slug, name_en, name_ar, price_egp, active)
  values ('rls-on', 'On', 'ع', 10, true), ('rls-off', 'Off', 'ع', 10, false);
  insert into public.shop_orders (order_no, name, phone, email, city, address, total_egp, proof_path)
  values ('K-RLS234', 'Test Buyer', '+201001234567', 'x@example.com', 'Cairo', '1 Test Street', 10, 'K-RLS234.jpg');
  declare
    who text;
    want integer;
    seen integer;
  begin
    select count(*) into want from public.shop_products where active;
    foreach who in array array['anon', 'authenticated'] loop
      perform set_config('role', who, true);
      select count(*) into seen from public.shop_products;
      if seen <> want or exists (select 1 from public.shop_products where slug = 'rls-off') then
        raise exception 'RLS_ISOLATION FAILED: % does not see exactly the active products', who;
      end if; checks := checks + 1;
      ok := false;
      begin perform 1 from public.shop_orders; exception when insufficient_privilege then ok := true; end;
      if not ok then raise exception 'RLS_ISOLATION FAILED: % can read shop_orders', who; end if; checks := checks + 1;
      ok := false;
      begin perform 1 from public.shop_order_items; exception when insufficient_privilege then ok := true; end;
      if not ok then raise exception 'RLS_ISOLATION FAILED: % can read shop_order_items', who; end if; checks := checks + 1;
      ok := false;
      begin
        insert into public.shop_orders (order_no, name, phone, email, city, address, total_egp, proof_path)
        values ('K-RLS999', 'Test Buyer', '+201001234567', 'x@example.com', 'Cairo', '1 Test Street', 1, 'x.jpg');
      exception when insufficient_privilege then ok := true; end;
      if not ok then raise exception 'RLS_ISOLATION FAILED: % can place an order straight into the table', who; end if; checks := checks + 1;
      ok := false;
      begin update public.shop_products set price_egp = 1; exception when insufficient_privilege then ok := true; end;
      if not ok then raise exception 'RLS_ISOLATION FAILED: % can change a product price', who; end if; checks := checks + 1;
    end loop;
    perform set_config('role', 'none', true);
  end;

  -- The order queue (0035): each seller reads only their own orders; nobody
  -- writes the table except the API (service role); anon reads nothing.
  perform set_config('role', 'none', true);
  insert into public.seller_orders (user_id, buyer_name, scent_text, size_ml, strength_pct)
  values (a, 'A buyer', 'Oud', 50, 25), (b, 'B buyer', 'Rose', 30, 20);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.seller_orders;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % orders, expected its own 1', n; end if; checks := checks + 1;
  select count(*) into n from public.seller_orders where user_id = a;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s orders'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.seller_orders (user_id, buyer_name, scent_text, size_ml, strength_pct) values (b, 'x', 'x', 1, 1);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B added an order around the API (Pro gate bypass)'; end if; checks := checks + 1;
  ok := false;
  begin update public.seller_orders set status = 'handed_over' where user_id = b;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed its order around the API'; end if; checks := checks + 1;
  ok := false;
  begin delete from public.seller_orders where user_id = a;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B could delete orders directly'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.seller_orders limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read seller_orders'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);
  if not exists (select 1 from public.plans where id = 'pro' and 'orders' = any (features))
     or exists (select 1 from public.plans where id = 'free' and 'orders' = any (features)) then
    raise exception 'RLS_ISOLATION FAILED: orders should be on Pro only';
  end if; checks := checks + 1;

  -- Journal reminders (0036): the job writes reminder_sends with the service
  -- role; an owner may read their own rows and write none; anon reads nothing.
  perform set_config('role', 'none', true);
  insert into public.reminder_sends (batch_id, user_id, milestone) values (batch_a, a, 'w1');
  insert into public.push_subscriptions (user_id, endpoint) values (a, 'https://push.example/a-' || a);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  ok := false;
  begin insert into public.reminder_sends (batch_id, user_id, milestone) values (gen_random_uuid(), b, 'w1');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a reminder_sends row'; end if; checks := checks + 1;
  select count(*) into n from public.reminder_sends;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees reminder rows that are not B''s'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.reminder_sends limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read reminder_sends'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- Web push (0037): the API writes push_subscriptions with the service role; an owner may
  -- read their own rows and write none; anon reads nothing.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  ok := false;
  begin insert into public.push_subscriptions (user_id, endpoint) values (b, 'https://push.example/x');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a push_subscriptions row'; end if; checks := checks + 1;
  select count(*) into n from public.push_subscriptions;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees A''s push subscriptions'; end if; checks := checks + 1;
  -- The owner can read their own rows (the data export includes both tables).
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  select count(*) into n from public.push_subscriptions;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: A sees % of its push subscriptions, expected 1', n; end if; checks := checks + 1;
  select count(*) into n from public.reminder_sends;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: A sees % of its reminder rows, expected 1', n; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.push_subscriptions limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read push_subscriptions'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- QR buyer page (0040): a buyer's feedback is read only by that order's
  -- seller; nobody writes it except the API; anon reads nothing.
  insert into public.order_feedback (order_id, user_id, rating)
  select id, user_id, 5 from public.seller_orders where user_id in (a, b);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.order_feedback;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % feedback rows, expected its own 1', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.order_feedback (order_id, user_id, rating) select id, b, 1 from public.seller_orders where user_id = b;
  exception when insufficient_privilege or unique_violation then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote feedback around the API'; end if; checks := checks + 1;
  ok := false;
  begin update public.order_feedback set rating = 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed a buyer''s feedback'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.order_feedback limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read order_feedback'; end if; checks := checks + 1;
  ok := false;
  begin perform buyer_code from public.seller_orders limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read buyer codes'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- Bring a friend (0042): each user reads only their own code and the
  -- friends they invited; only the API's functions write; anon reads nothing.
  insert into public.invite_codes (user_id, code) values (a, 'aaaa2222'), (b, 'bbbb3333');
  insert into public.referrals (user_id, friend_id) values (a, b);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.invite_codes;
  if n <> 1 then raise exception 'RLS_ISOLATION FAILED: B sees % invite codes, expected its own 1', n; end if; checks := checks + 1;
  select count(*) into n from public.referrals;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % referrals made by A', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.referrals (user_id, friend_id) values (b, a);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a referral around the API'; end if; checks := checks + 1;
  ok := false;
  begin update public.invite_codes set code = 'cccc4444';
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B changed an invite code'; end if; checks := checks + 1;
  ok := false;
  begin perform public.claim_invite(b, 'aaaa2222');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B ran claim_invite'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.invite_codes limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read invite codes'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- Stock history (0044): each user reads only their own movements; only
  -- move_stock() (service role) writes; anon reads nothing.
  perform public.move_stock(a, f_shared, 'bought', 5);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.inventory_movements;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % of A''s stock movements', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.inventory_movements (user_id, fragrance_id, kind, delta_g, stock_after_g) values (b, f_shared, 'bought', 1, 51);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a stock movement around the API'; end if; checks := checks + 1;
  ok := false;
  begin perform public.move_stock(b, f_shared, 'bought', 1);
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B ran move_stock'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.inventory_movements limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read stock movements'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- Research notes (0045): each user reads and writes only their own; anon nothing.
  insert into public.research_notes (user_id, body) values (a, 'A''s research note');
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.research_notes;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % of A''s research notes', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.research_notes (user_id, body) values (a, 'Forged');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote a research note as A'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.research_notes limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read research notes'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- Ethanol types (0051): each user reads and writes only their own; anon nothing.
  insert into public.ethanol_types (user_id, name, price_per_l) values (a, 'Supplier A 96%', 180);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.ethanol_types;
  if n <> 0 then raise exception 'RLS_ISOLATION FAILED: B sees % of A''s ethanol types', n; end if; checks := checks + 1;
  ok := false;
  begin insert into public.ethanol_types (user_id, name) values (a, 'Forged');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: B wrote an ethanol type as A'; end if; checks := checks + 1;
  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.ethanol_types limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RLS_ISOLATION FAILED: anon can read ethanol types'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  raise exception 'RLS_ISOLATION PASSED: % checks (rolled back, nothing kept)', checks;
end
$$;
