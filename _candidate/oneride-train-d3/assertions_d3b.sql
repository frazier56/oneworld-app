do $proof$
declare
  rid uuid; rider uuid; drv uuid; stranger uuid := gen_random_uuid(); n int; t text; r record; ses uuid := gen_random_uuid(); bogus uuid := gen_random_uuid(); d record;
begin
  select id, rider_id, booked_driver_id into rid, rider, drv from public.ride_requests where status='booked' and booked_driver_id is not null limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride with a driver'; end if;
  -- give the ride coordinates so progress can be computed, then make it in progress
  update public.ride_requests set pickup = jsonb_build_object('label','Proof pickup','lat',6.2,'lng',-75.6), dropoff = jsonb_build_object('label','Proof drop-off 1234 Home St','lat',6.3,'lng',-75.5), status='in_progress', started_at = now(), driver_started_at = now(), rider_started_at = now() where id = rid;
  if not (select relrowsecurity from pg_class where oid='public.ride_trip_shares'::regclass) then raise exception 'PROOF_FAIL rls off'; end if;
  select count(*) into n from pg_policy where polrelid='public.ride_trip_shares'::regclass; if n <> 0 then raise exception 'PROOF_FAIL policies'; end if;
  -- grants: anon only the public reader
  if has_function_privilege('anon','public.ride_trip_share_info(uuid)','execute') or has_function_privilege('anon','public.ride_trip_share_set_destination(uuid,boolean)','execute')
    then raise exception 'PROOF_FAIL anon can run owner functions'; end if;
  if not has_function_privilege('anon','public.ride_trip_public(text)','execute') then raise exception 'PROOF_FAIL anon cannot read public'; end if;
  if has_table_privilege('anon','public.ride_trip_shares','select') or has_table_privilege('authenticated','public.ride_trip_shares','select') then raise exception 'PROOF_FAIL table readable'; end if;
  -- the driver (or rider if no driver row) creates a link; the rider turns the destination on later
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; t := public.ride_trip_share_create(rid); reset role;
  -- sharing off (no state row): nothing
  delete from public.ride_location_sharing where ride_id = rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers with no sharing row'; end if;
  -- sharing on but NO session: nothing
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv, true, now(), null);
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers with null session'; end if;
  -- session on: one row, status only so far (no point yet), destination hidden by default
  update public.ride_location_sharing set session_id = ses where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.status is distinct from 'in_progress' or r.lat is not null then raise exception 'PROOF_FAIL row without point'; end if;
  -- a point from ANOTHER session is never shown
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng, session_id) values (rid, drv, 6.25, -75.55, bogus);
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is not null or r.located_at is not null then raise exception 'PROOF_FAIL showed a point of another session'; end if;
  -- the current session's point is shown; progress and minutes present; destination still hidden
  update public.ride_driver_location set session_id = ses where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is null then raise exception 'PROOF_FAIL current session point missing'; end if;
  if r.progress_pct is null or r.progress_pct < 0 or r.progress_pct > 100 then raise exception 'PROOF_FAIL progress %', r.progress_pct; end if;
  if r.eta_min is null then raise exception 'PROOF_FAIL eta missing'; end if;
  if r.drop_lat is not null or r.drop_lng is not null or r.drop_label is not null then raise exception 'PROOF_FAIL destination shown by default'; end if;
  -- the rider's info shows the flag off; a stranger and the driver cannot change it
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; select * into d from public.ride_trip_share_info(rid); reset role;
  if d.token is distinct from t or d.show_destination is not false then raise exception 'PROOF_FAIL info default'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', stranger, 'role','authenticated')::text, true);
  set local role authenticated;
  begin perform public.ride_trip_share_set_destination(rid, true); reset role; raise exception 'PROOF_FAIL stranger set destination';
  exception when sqlstate '42501' then reset role; end;
  set local role authenticated;
  begin perform public.ride_trip_share_info(rid); reset role; raise exception 'PROOF_FAIL stranger info';
  exception when sqlstate '42501' then reset role; end;
  if drv is not null and drv is distinct from rider then
    perform set_config('request.jwt.claims', json_build_object('sub', drv, 'role','authenticated')::text, true);
    set local role authenticated;
    begin perform public.ride_trip_share_set_destination(rid, true); reset role; raise exception 'PROOF_FAIL driver set destination';
    exception when sqlstate '42501' then reset role; end;
  end if;
  set local role anon;
  begin perform public.ride_trip_share_set_destination(rid, true); reset role; raise exception 'PROOF_FAIL anon set destination';
  exception when insufficient_privilege then reset role; end;
  -- rider turns the destination on: the point and label appear; off again: gone
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; n := public.ride_trip_share_set_destination(rid, true); reset role;
  if n < 1 then raise exception 'PROOF_FAIL set destination count'; end if;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.drop_lat is null or r.drop_label is null then raise exception 'PROOF_FAIL destination not shown after toggle on'; end if;
  set local role authenticated; n := public.ride_trip_share_set_destination(rid, false); reset role;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.drop_lat is not null or r.drop_label is not null then raise exception 'PROOF_FAIL destination still shown after toggle off'; end if;
  -- no PII-named output column
  select count(*) into n from pg_proc p, unnest(p.proargnames) a where p.proname='ride_trip_public' and a ~* '(phone|email|rider|pay|pickup|amount|stripe|price|home|address)';
  if n <> 0 then raise exception 'PROOF_FAIL non-whitelisted output column'; end if;
  -- new session (Stop then Share again): the old point is no longer the current session's, so no dot
  update public.ride_location_sharing set session_id = gen_random_uuid() where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is not null then raise exception 'PROOF_FAIL old-session point after a new session'; end if;
  update public.ride_location_sharing set session_id = ses where ride_id = rid;
  -- Stop: nothing
  update public.ride_location_sharing set sharing = false, session_id = null where ride_id = rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers after Stop'; end if;
  -- ride ends: nothing, even if sharing is forced on
  update public.ride_location_sharing set sharing = true, session_id = ses where ride_id = rid;
  update public.ride_requests set status = 'cancelled', cancelled_at = now() where id = rid;
  update public.ride_location_sharing set sharing = true, session_id = ses where ride_id = rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers on an ended ride'; end if;
  -- bogus / malformed tokens
  set local role anon;
  select count(*) into n from public.ride_trip_public(repeat('ab',32)); if n <> 0 then reset role; raise exception 'PROOF_FAIL bogus'; end if;
  select count(*) into n from public.ride_trip_public('x'); if n <> 0 then reset role; raise exception 'PROOF_FAIL malformed'; end if;
  reset role;
  raise exception 'PROOF_OK_ROLLBACK';
end $proof$;
