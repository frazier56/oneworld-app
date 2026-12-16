-- D2g proof. Run AFTER the migration text, in the same transaction; it ALWAYS ends with an exception, so nothing is kept.
-- Inside one transaction now() is constant, so a fix with age 0 is "acquired at the session start" and age>0 is "before it".
create function pg_temp.try(q text) returns text language plpgsql as $f$ begin execute q; return 'ok'; exception when others then return sqlstate||':'||sqlerrm; end $f$;
grant execute on function pg_temp.try(text) to public;
do $proof$
declare
  rid uuid; rider uuid; drv uuid; stranger uuid := gen_random_uuid(); n int; r text; j jsonb; ss uuid; ss2 uuid; v1 bigint; v2 bigint;
  fl text[] := array['ride_share_start(uuid,boolean,bigint)','ride_share_stop(uuid,bigint)','ride_share_location(uuid,double precision,double precision,real,uuid,integer)','ride_driver_location_get(uuid)'];
  f text;
begin
  select id, rider_id into rid, rider from public.ride_requests where status='booked' limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride'; end if;
  select id into drv from public.profiles where id <> rider order by id limit 1;
  if drv is null then raise exception 'PROOF_FAIL need 2 profiles'; end if;
  update public.ride_requests set booked_driver_id = drv, driver_on_way_at = now(), status = 'booked' where id = rid;
  delete from public.ride_location_sharing where ride_id = rid; delete from public.ride_driver_location where ride_id = rid;
  foreach f in array fl loop
    if has_function_privilege('anon','public.'||f,'execute') then raise exception 'PROOF_FAIL anon can execute %', f; end if;
    if not has_function_privilege('authenticated','public.'||f,'execute') then raise exception 'PROOF_FAIL authenticated cannot execute %', f; end if;
  end loop;
  if exists(select 1 from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname in ('ride_share_start','ride_share_stop','ride_share_location','ride_driver_location_get') and p.oid::regprocedure::text <> all(array['ride_share_start(uuid,boolean,bigint)','ride_share_stop(uuid,bigint)','ride_share_location(uuid,double precision,double precision,real,uuid,integer)','ride_driver_location_get(uuid)'])) then raise exception 'PROOF_FAIL an old overload is still present'; end if;
  -- stranger and rider cannot start, publish, read
  foreach f in array array[stranger::text, rider::text] loop
    perform set_config('request.jwt.claims', json_build_object('sub', f, 'role','authenticated')::text, true); set local role authenticated;
    r := pg_temp.try(format('select public.ride_share_start(%L, true, 5)', rid)); if r not like '42501%' then reset role; raise exception 'PROOF_FAIL % start: %', f, r; end if;
    r := pg_temp.try(format('select public.ride_share_location(%L, 6.2, -75.5, null, %L, 0)', rid, gen_random_uuid())); if r not like '42501%' then reset role; raise exception 'PROOF_FAIL % publish: %', f, r; end if;
    reset role;
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true); set local role authenticated;
  -- publish with no row: a verdict, not an exception
  j := public.ride_share_location(rid, 6.2, -75.5, null, gen_random_uuid(), 0);
  if (j->>'accepted')::boolean or j->>'reason' <> 'off' then reset role; raise exception 'PROOF_FAIL publish before start %', j; end if;
  -- passive start creates ON v1 once; repeating it never rotates the session
  j := public.ride_share_start(rid,false,null); ss := (j->>'session')::uuid; v1 := (j->>'version')::bigint;
  if j->>'state' <> 'on' or ss is null or v1 <> 1 then reset role; raise exception 'PROOF_FAIL first passive start %', j; end if;
  j := public.ride_share_start(rid,false,null); if (j->>'session')::uuid <> ss or (j->>'version')::bigint <> v1 then reset role; raise exception 'PROOF_FAIL passive start moved the session or version %', j; end if;
  -- publish: wrong / null session refused; fix older than the session refused (age>0); accepted at age 0
  j := public.ride_share_location(rid, 6.2, -75.5, null, gen_random_uuid(), 0); if (j->>'accepted')::boolean or j->>'reason' <> 'stale_session' then reset role; raise exception 'PROOF_FAIL wrong session %', j; end if;
  j := public.ride_share_location(rid, 6.2, -75.5, null, null, 0); if (j->>'accepted')::boolean then reset role; raise exception 'PROOF_FAIL null session %', j; end if;
  j := public.ride_share_location(rid, 6.2, -75.5, null, ss, null); if (j->>'accepted')::boolean or j->>'reason' <> 'no_fix_time' then reset role; raise exception 'PROOF_FAIL no fix time accepted %', j; end if;
  j := public.ride_share_location(rid, 6.2, -75.5, null, ss, 150); if (j->>'accepted')::boolean or j->>'reason' <> 'fix_before_session' then reset role; raise exception 'PROOF_FAIL fix older than session accepted %', j; end if;
  j := public.ride_share_location(rid, 6.2, -75.5, 10, ss, 0); if not (j->>'accepted')::boolean then reset role; raise exception 'PROOF_FAIL good fix refused %', j; end if;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true); set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid) where lat is not null and version = v1 and session_id = ss; reset role;
  if n <> 1 then raise exception 'PROOF_FAIL rider read %', n; end if;
  -- STOP wins: intent 10. Version bumps (also on a repeated stop). Point gone. A passive start does not reopen it.
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true); set local role authenticated;
  j := public.ride_share_stop(rid, 10); v2 := (j->>'version')::bigint; if j->>'state' <> 'off' or v2 <= v1 then reset role; raise exception 'PROOF_FAIL stop %', j; end if;
  j := public.ride_share_stop(rid, 11); if (j->>'version')::bigint <= v2 then reset role; raise exception 'PROOF_FAIL repeated stop did not bump version %', j; end if; v2 := (j->>'version')::bigint;
  j := public.ride_share_start(rid,false,null); if j->>'state' <> 'off' then reset role; raise exception 'PROOF_FAIL passive start reopened a stopped ride %', j; end if;
  -- MAX TRACE 1: an EARLIER forced Start (intent 5) arrives after the confirmed Stop (intent 11): refused, stays off
  j := public.ride_share_start(rid,true,5); if not coalesce((j->>'refused')::boolean,false) or j->>'state' <> 'off' then reset role; raise exception 'PROOF_FAIL late forced start reopened sharing %', j; end if;
  -- late publish with the old session after stop: refused
  j := public.ride_share_location(rid, 9.9, -70, null, ss, 0); if (j->>'accepted')::boolean then reset role; raise exception 'PROOF_FAIL publish after stop %', j; end if;
  reset role;
  select count(*) into n from public.ride_driver_location where ride_id = rid; if n <> 0 then raise exception 'PROOF_FAIL point kept after stop'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true); set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid) where lat is not null; reset role; if n <> 0 then raise exception 'PROOF_FAIL rider reads a point after stop'; end if;
  -- explicit Share again (intent 20): new session, higher version; the OLD session publish is refused (MAX TRACE 2/3 server side)
  perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true); set local role authenticated;
  j := public.ride_share_start(rid,true,20); ss2 := (j->>'session')::uuid; if j->>'state' <> 'on' or ss2 is null or ss2 = ss or (j->>'version')::bigint <= v2 then reset role; raise exception 'PROOF_FAIL explicit restart %', j; end if; v1 := (j->>'version')::bigint;
  j := public.ride_share_location(rid, 9.9, -70, null, ss, 0); if (j->>'accepted')::boolean then reset role; raise exception 'PROOF_FAIL old-session publish accepted %', j; end if;
  -- MAX TRACE 3: a fix acquired 175 ms before the restart, delivered now: refused, never shown
  j := public.ride_share_location(rid, 9.9, -70, null, ss2, 175); if (j->>'accepted')::boolean or j->>'reason' <> 'fix_before_session' then reset role; raise exception 'PROOF_FAIL fix acquired while off accepted %', j; end if;
  -- an OLDER stop (intent 15) arriving after the newer Share (20) is refused; sharing stays on
  j := public.ride_share_stop(rid, 15); if not coalesce((j->>'refused')::boolean,false) or j->>'state' <> 'on' then reset role; raise exception 'PROOF_FAIL older stop beat newer share %', j; end if;
  j := public.ride_share_location(rid, 6.4, -75.7, null, ss2, 0); if not (j->>'accepted')::boolean then reset role; raise exception 'PROOF_FAIL new session publish refused %', j; end if;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true); set local role authenticated;
  select count(*) into n from public.ride_driver_location_get(rid) where lat = 6.4 and session_id = ss2; reset role; if n <> 1 then raise exception 'PROOF_FAIL rider does not see the new point'; end if;
  -- ride ends: sharing closes and the version moves
  update public.ride_requests set status = 'completed' where id = rid;
  if (select sharing from public.ride_location_sharing where ride_id = rid) then raise exception 'PROOF_FAIL still sharing after ride end'; end if;
  raise exception 'PROOF_OK_ROLLED_BACK all D2g checks passed';
end $proof$;
