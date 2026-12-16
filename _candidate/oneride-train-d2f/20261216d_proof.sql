-- D2f proof. Run AFTER the migration text inside the same transaction; it always ends with an exception, so nothing is kept.
create function pg_temp.try(q text) returns text language plpgsql as $f$ begin execute q; return 'ok'; exception when others then return sqlstate||':'||sqlerrm; end $f$;
grant execute on function pg_temp.try(text) to public;
do $proof$
declare
  rid uuid; rider uuid; drv uuid; drv2 uuid; stranger uuid := gen_random_uuid(); n int; r text; st text; sn timestamptz; ss uuid; ss2 uuid; ss3 uuid;
  function_list text[] := array['ride_share_start(uuid,boolean)','ride_share_stop(uuid)','ride_share_location(uuid,double precision,double precision,real,uuid)','ride_driver_location_get(uuid)'];
  f text;
begin
  select id, rider_id into rid, rider from public.ride_requests where status='booked' limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride'; end if;
  select id into drv from public.profiles where id <> rider order by id limit 1;
  select id into drv2 from public.profiles where id not in (rider, drv) order by id limit 1;
  if drv is null or drv2 is null then raise exception 'PROOF_FAIL need 3 profiles'; end if;
  update public.ride_requests set booked_driver_id = drv, driver_on_way_at = now(), status = 'booked' where id = rid;
  -- schema
  if not (select relrowsecurity from pg_class where oid = 'public.ride_location_sharing'::regclass) then raise exception 'PROOF_FAIL rls off'; end if;
  if has_table_privilege('anon','public.ride_location_sharing','select,insert,update,delete') or has_table_privilege('authenticated','public.ride_location_sharing','select,insert,update,delete') then raise exception 'PROOF_FAIL table grants'; end if;
  if (select count(*) from pg_policy where polrelid='public.ride_location_sharing'::regclass) <> 0 then raise exception 'PROOF_FAIL policies'; end if;
  foreach f in array function_list loop
    if has_function_privilege('anon','public.'||f,'execute') then raise exception 'PROOF_FAIL anon can execute %', f; end if;
    if not has_function_privilege('authenticated','public.'||f,'execute') then raise exception 'PROOF_FAIL authenticated cannot execute %', f; end if;
  end loop;

  -- stranger and rider: no start, no publish, no read, stop is a silent no-op that creates nothing
  foreach f in array array[stranger::text, rider::text] loop
    perform set_config('request.jwt.claims', json_build_object('sub', f, 'role','authenticated')::text, true);
    set local role authenticated;
    r := pg_temp.try(format('select public.ride_share_start(%L, true)', rid)); if r not like '42501%' then reset role; raise exception 'PROOF_FAIL % start: %', f, r; end if;
    r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L)', rid, gen_random_uuid())); if r not like '42501%' then reset role; raise exception 'PROOF_FAIL % publish: %', f, r; end if;
    r := pg_temp.try(format('select public.ride_share_stop(%L)', rid)); if r <> 'ok' then reset role; raise exception 'PROOF_FAIL % stop: %', f, r; end if;
    reset role;
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', stranger, 'role','authenticated')::text, true);
  set local role authenticated;
  r := pg_temp.try(format('select * from public.ride_driver_location_get(%L)', rid)); reset role;
  if r not like '42501%' then raise exception 'PROOF_FAIL stranger read: %', r; end if;
  select count(*) into n from public.ride_location_sharing where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL non-driver stop created a row'; end if;

  -- driver: publish before start refused; start gives a session; current session accepted; wrong/old/null refused
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true);
  set local role authenticated;
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L)', rid, gen_random_uuid()));
  if r not like '55000:%sharing is off%' then reset role; raise exception 'PROOF_FAIL publish before start: %', r; end if;
  select ((public.ride_share_start(rid,false))->>'session')::uuid into ss; if ss is null then reset role; raise exception 'PROOF_FAIL no session on start'; end if;
  select ((public.ride_share_start(rid,false))->>'session')::uuid into ss2; if ss2 is distinct from ss then reset role; raise exception 'PROOF_FAIL auto start rotated the session'; end if;
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L)', rid, gen_random_uuid()));
  if r not like '55000:%stale%' then reset role; raise exception 'PROOF_FAIL wrong session accepted: %', r; end if;
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, null)', rid));
  if r not like '55000:%stale%' then reset role; raise exception 'PROOF_FAIL null session accepted: %', r; end if;
  perform public.ride_share_location(rid, 6.2, -75.5, 10, ss);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  select count(*), max(server_now) into n, sn from public.ride_driver_location_get(rid); reset role;
  if n <> 1 or sn is null then raise exception 'PROOF_FAIL rider read % %', n, sn; end if;
  -- Stop invalidates: old session refused, point gone, auto start does not revive, rider reads nothing
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true);
  set local role authenticated;
  perform public.ride_share_stop(rid); perform public.ride_share_stop(rid);
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.3, -75.6, null, %L)', rid, ss));
  if r not like '55000:%' then reset role; raise exception 'PROOF_FAIL publish after stop: %', r; end if;
  select (public.ride_share_start(rid,false))->>'state' into st; if st <> 'off' then reset role; raise exception 'PROOF_FAIL auto start revived: %', st; end if;
  reset role;
  select count(*) into n from public.ride_driver_location where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL point kept after stop'; end if;
  if (select session_id from public.ride_location_sharing where ride_id = rid) is not null then raise exception 'PROOF_FAIL session kept after stop'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL rider still reads after stop'; end if;
  -- Max's trace: explicit Share again gets a NEW session; the delayed publish from the OLD session is refused and never shown
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true);
  set local role authenticated;
  select ((public.ride_share_start(rid,true))->>'session')::uuid into ss2; if ss2 is null or ss2 = ss then reset role; raise exception 'PROOF_FAIL explicit restart reused session'; end if;
  r := pg_temp.try(format('select public.ride_share_location(%L, 9.9, -70.0, null, %L)', rid, ss));
  if r not like '55000:%stale%' then reset role; raise exception 'PROOF_FAIL old-session publish accepted after restart: %', r; end if;
  reset role;
  select count(*) into n from public.ride_driver_location where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL old point written'; end if;
  set local role authenticated; perform public.ride_share_location(rid, 6.4, -75.7, null, ss2); reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid); reset role;
  if n <> 1 then raise exception 'PROOF_FAIL rider cannot read current session point'; end if;
  -- a point left over from an older session is never read (simulate it directly)
  update public.ride_driver_location set session_id = ss where ride_id = rid;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL rider read an old-session point'; end if;
  update public.ride_driver_location set session_id = ss2 where ride_id = rid;

  -- driver changes: sharing off, point gone, session cleared, old driver locked out, new driver gets a new session
  update public.ride_requests set booked_driver_id = drv2 where id = rid;
  select count(*) into n from public.ride_driver_location where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL point kept after driver change'; end if;
  if (select sharing or session_id is not null from public.ride_location_sharing where ride_id = rid) then raise exception 'PROOF_FAIL sharing/session kept after driver change'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true);
  set local role authenticated;
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L)', rid, ss2)); reset role;
  if r not like '42501%' then raise exception 'PROOF_FAIL old driver publish: %', r; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', drv2, 'role','authenticated')::text, true);
  set local role authenticated;
  select ((public.ride_share_start(rid,false))->>'session')::uuid into ss3; reset role;
  if ss3 is null or ss3 in (ss, ss2) then raise exception 'PROOF_FAIL new driver session'; end if;

  -- terminal status clears everything and refuses publishes
  set local role authenticated; perform public.ride_share_location(rid, 6.2, -75.5, null, ss3); reset role;
  update public.ride_requests set status='cancelled' where id = rid;
  select count(*) into n from public.ride_driver_location where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL point kept on cancel'; end if;
  if (select sharing or session_id is not null from public.ride_location_sharing where ride_id = rid) then raise exception 'PROOF_FAIL sharing/session kept on cancel'; end if;
  set local role authenticated;
  r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L)', rid, ss3)); reset role;
  if r not like '55000%' then raise exception 'PROOF_FAIL publish after cancel: %', r; end if;
  raise exception 'PROOF_OK all checks passed (rolled back)';
end $proof$;
