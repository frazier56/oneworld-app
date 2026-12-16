-- Rolled-back proof for D2j (ride_trip_public.age_ms = server-side age of the dot). Ends in PROOF_OK_ROLLBACK on success; every other message is a failure.
do $proof$
declare rid uuid; rider uuid; drv uuid; t text; r record; ses uuid := gen_random_uuid();
begin
  select id, rider_id, booked_driver_id into rid, rider, drv from public.ride_requests where status='booked' and booked_driver_id is not null limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride with a driver'; end if;
  delete from public.ride_location_sharing where ride_id = rid;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv, true, now(), ses);
  delete from public.ride_driver_location where ride_id = rid;
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng, session_id, updated_at) values (rid, drv, 6.25, -75.55, ses, now() - interval '200 seconds');
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; t := public.ride_trip_share_create(rid); reset role;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.age_ms is null or r.age_ms < 199000 or r.age_ms > 215000 then raise exception 'PROOF_FAIL age_ms wrong: %', r.age_ms; end if;
  update public.ride_driver_location set updated_at = now() - interval '6 minutes' where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is not null or r.age_ms is not null then raise exception 'PROOF_FAIL 6-minute-old point or age shown'; end if;
  raise exception 'PROOF_OK_ROLLBACK';
end $proof$;
