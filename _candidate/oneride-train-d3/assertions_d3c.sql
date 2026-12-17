-- Rolled-back proof for D3c (public link bound to its driver; 5-minute dot window). Ends in PROOF_OK_ROLLBACK on success; every other message is a failure.
do $proof$
declare
  rid uuid; rider uuid; drv uuid; drv2 uuid; n int; t text; t2 text; r record; ses uuid := gen_random_uuid(); ses2 uuid := gen_random_uuid();
begin
  select id, rider_id, booked_driver_id into rid, rider, drv from public.ride_requests where status='booked' and booked_driver_id is not null limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride with a driver'; end if;
  select id into drv2 from public.profiles where id <> drv and id <> rider limit 1;
  if drv2 is null then raise exception 'PROOF_FAIL no second profile'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='ride_trip_shares' and column_name='driver_id') then raise exception 'PROOF_FAIL no driver_id column'; end if;
  if not exists (select 1 from pg_trigger where tgname='ride_trip_shares_follow_driver' and not tgisinternal) then raise exception 'PROOF_FAIL trigger missing'; end if;
  update public.ride_requests set pickup = jsonb_build_object('label','Proof pickup','lat',6.2,'lng',-75.6), dropoff = jsonb_build_object('label','Proof drop-off','lat',6.3,'lng',-75.5) where id = rid;
  delete from public.ride_location_sharing where ride_id = rid;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv, true, now(), ses);
  delete from public.ride_driver_location where ride_id = rid;
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng, session_id) values (rid, drv, 6.25, -75.55, ses);
  -- the rider makes a link while driver A is booked; it works
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; t := public.ride_trip_share_create(rid); reset role;
  if (select driver_id from public.ride_trip_shares where token = t) is distinct from drv then raise exception 'PROOF_FAIL link not bound to the booked driver'; end if;
  set local role authenticated; if public.ride_trip_share_create(rid) is distinct from t then reset role; raise exception 'PROOF_FAIL link not reused'; end if; reset role;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is null then raise exception 'PROOF_FAIL link does not work for its own driver'; end if;
  -- 5-minute window: 4 minutes old is shown, 6 minutes old is not
  update public.ride_driver_location set updated_at = now() - interval '4 minutes' where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is null then raise exception 'PROOF_FAIL 4-minute-old point hidden'; end if;
  update public.ride_driver_location set updated_at = now() - interval '6 minutes' where ride_id = rid;
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is not null then raise exception 'PROOF_FAIL 6-minute-old point shown'; end if;
  update public.ride_driver_location set updated_at = now() where ride_id = rid;
  -- reassignment to driver B: the old link is revoked on the spot and stays closed even after B starts sharing
  update public.ride_requests set booked_driver_id = drv2 where id = rid;
  if exists (select 1 from public.ride_trip_shares where token = t and revoked_at is null) then raise exception 'PROOF_FAIL old link still live after reassignment'; end if;
  delete from public.ride_location_sharing where ride_id = rid;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv2, true, now(), ses2);
  delete from public.ride_driver_location where ride_id = rid;
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng, session_id) values (rid, drv2, 6.26, -75.54, ses2);
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL old link shows the replacement driver'; end if;
  -- the rider sees no link for the new driver until one is created
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; select count(*) into n from public.ride_trip_share_info(rid); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL info still shows the old link'; end if;
  set local role authenticated; if public.ride_trip_share_get(rid) is not null then reset role; raise exception 'PROOF_FAIL get still shows the old link'; end if; reset role;
  -- creating a new link gives a NEW token bound to B; the old token stays dead
  set local role authenticated; t2 := public.ride_trip_share_create(rid); reset role;
  if t2 = t then raise exception 'PROOF_FAIL old token reused'; end if;
  set local role anon; select * into r from public.ride_trip_public(t2); reset role;
  if r.lat is null then raise exception 'PROOF_FAIL new link does not work for driver B'; end if;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL old token alive beside the new one'; end if;
  -- A -> B -> A: going back to driver A must not reopen the first link, and B's link closes
  update public.ride_requests set booked_driver_id = drv where id = rid;
  update public.ride_location_sharing set driver_id = drv where ride_id = rid;
  update public.ride_driver_location set driver_id = drv where ride_id = rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL A -> B -> A reopened the first link'; end if;
  set local role anon; select count(*) into n from public.ride_trip_public(t2); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL B link alive after B was replaced'; end if;
  -- driver removed (null): everything closed
  begin update public.ride_requests set booked_driver_id = null where id = rid; exception when check_violation then null; end;
  if exists (select 1 from public.ride_trip_shares where ride_id = rid and revoked_at is null) then raise exception 'PROOF_FAIL live link with no driver'; end if;
  -- grants unchanged
  if has_function_privilege('anon','public.ride_trip_share_create(uuid)','execute') or has_function_privilege('anon','public.ride_trip_share_info(uuid)','execute') or has_function_privilege('anon','public.ride_trip_share_get(uuid)','execute') then raise exception 'PROOF_FAIL anon can run owner functions'; end if;
  if not has_function_privilege('anon','public.ride_trip_public(text)','execute') then raise exception 'PROOF_FAIL anon cannot read public'; end if;
  if has_function_privilege('anon','public.ride_trip_shares_follow_driver()','execute') or has_function_privilege('authenticated','public.ride_trip_shares_follow_driver()','execute') then raise exception 'PROOF_FAIL trigger function callable'; end if;
  if has_table_privilege('anon','public.ride_trip_shares','select') or has_table_privilege('authenticated','public.ride_trip_shares','select') then raise exception 'PROOF_FAIL table readable'; end if;
  raise exception 'PROOF_OK_ROLLBACK';
end $proof$;
