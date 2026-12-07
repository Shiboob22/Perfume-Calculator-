-- Research notes (0045): owner-only through RLS, the 500 guard, update keeps
-- the owner. Run against STAGING; always ends by raising, so nothing is kept.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
  nid uuid;
  checks int := 0;
  ok boolean;
begin
  insert into auth.users (id, email, aud, role)
  values (a, 'rn-a-' || a || '@example.test', 'authenticated', 'authenticated'),
         (b, 'rn-b-' || b || '@example.test', 'authenticated', 'authenticated');

  -- A writes as itself (user_id from auth.uid()).
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('role', 'authenticated', true);
  insert into public.research_notes (about, body) values ('Oud Nights 15%', 'Smoky on top.') returning id into nid;
  select count(*) into n from public.research_notes where user_id = a;
  if n <> 1 then raise exception 'RESEARCH_NOTES FAILED: A has % notes', n; end if; checks := checks + 1;
  update public.research_notes set body = 'Smoky, then sweet.', user_id = b where id = nid;
  select count(*) into n from public.research_notes where id = nid and user_id = a and body = 'Smoky, then sweet.';
  if n <> 1 then raise exception 'RESEARCH_NOTES FAILED: update lost the owner or the text'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.research_notes (body) values ('   ');
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'RESEARCH_NOTES FAILED: a blank note was saved'; end if; checks := checks + 1;
  ok := false;
  begin insert into public.research_notes (user_id, body) values (b, 'Forged.');
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RESEARCH_NOTES FAILED: A wrote a note as B'; end if; checks := checks + 1;

  -- B sees, edits and deletes none of A's.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  select count(*) into n from public.research_notes;
  if n <> 0 then raise exception 'RESEARCH_NOTES FAILED: B sees % of A''s notes', n; end if; checks := checks + 1;
  update public.research_notes set body = 'B was here' where id = nid;
  delete from public.research_notes where id = nid;
  perform set_config('role', 'none', true);
  select count(*) into n from public.research_notes where id = nid and body = 'Smoky, then sweet.';
  if n <> 1 then raise exception 'RESEARCH_NOTES FAILED: B changed or deleted A''s note'; end if; checks := checks + 1;

  perform set_config('role', 'anon', true);
  ok := false;
  begin perform 1 from public.research_notes limit 1;
  exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'RESEARCH_NOTES FAILED: anon can read notes'; end if; checks := checks + 1;
  perform set_config('role', 'none', true);

  -- The 500 guard.
  insert into public.research_notes (user_id, body) select a, 'n' || g from generate_series(2, 500) g;
  ok := false;
  begin insert into public.research_notes (user_id, body) values (a, 'one too many');
  exception when program_limit_exceeded then ok := true; end;
  if not ok then raise exception 'RESEARCH_NOTES FAILED: note 501 was saved'; end if; checks := checks + 1;

  -- Deleting the account takes the notes.
  delete from auth.users where id = a;
  select count(*) into n from public.research_notes where user_id = a;
  if n <> 0 then raise exception 'RESEARCH_NOTES FAILED: % notes outlived the account', n; end if; checks := checks + 1;

  raise exception 'RESEARCH_NOTES PASSED: % checks (rolled back, nothing kept)', checks;
end
$$;
