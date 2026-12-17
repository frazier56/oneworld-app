-- Rolled-back proof for D3g (status-only public link). Ends in PROOF_OK_ROLLBACK on success; every other message is a failure.
do $proof$
declare
  rid uuid; rider uuid; drv uuid; drv2 uuid; n int; t text; ses uuid := gen_random_uuid();
begin
  select id, rider_id, booked_driver_id into rid, rider, drv from public.ride_requests where status='booked' and booked_driver_id is not null limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride with a driver'; end if;
  select id into drv2 from public.profiles where id <> drv and id <> rider limit 1;
  update public.ride_requests set pickup = jsonb_build_object('label','Proof pickup','lat',6.2,'lng',-75.6), dropoff = jsonb_build_object('label','Proof drop-off','lat',6.3,'lng',-75.5) where id = rid;
  -- 1. the function returns no position columns at all
  if pg_get_function_result((select oid from pg_proc where proname='ride_trip_public' and pronamespace='public'::regnamespace)) ~* '(^|[ ,(])(lat|lng|located_at|eta_min|progress_pct) ' then raise exception 'PROOF_FAIL position columns still returned'; end if;
  -- 2. active ride, NO sharing session at all: link works, status only
  delete from public.ride_location_sharing where ride_id = rid; delete from public.ride_driver_location where ride_id = rid;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; t := public.ride_trip_share_create(rid); reset role;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 1 then raise exception 'PROOF_FAIL link dead with live location off (no session)'; end if;
  -- 3. after a confirmed Stop (sharing=false, session cleared): still works
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv, false, now(), null);
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 1 then raise exception 'PROOF_FAIL link dead after a confirmed Stop'; end if;
  -- 4. legacy ACTIVE session with a saved point: response must still carry no position, and the row is the same shape
  delete from public.ride_location_sharing where ride_id = rid;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id) values (rid, drv, true, now(), ses);
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng, session_id) values (rid, drv, 6.25, -75.55, ses);
  if (select to_jsonb(x) from public.ride_trip_public(t) x) ?| array['lat','lng','located_at','eta_min','progress_pct'] then raise exception 'PROOF_FAIL position keys in public response'; end if;
  if (select to_jsonb(x)::text from public.ride_trip_public(t) x) ~ '6\.25|-75\.55' then raise exception 'PROOF_FAIL coordinate value leaked'; end if;
  -- 5. destination hidden unless the rider turned it on
  if (select drop_label from public.ride_trip_public(t)) is not null then raise exception 'PROOF_FAIL drop-off shown without consent'; end if;
  update public.ride_trip_shares set show_destination = true where token = t;
  if (select drop_label from public.ride_trip_public(t)) is distinct from 'Proof drop-off' then raise exception 'PROOF_FAIL drop-off missing when shown'; end if;
  update public.ride_trip_shares set show_destination = false where token = t;
  -- 6. closed cases stay closed: bad token, revoked, wrong driver, ride not active
  set local role anon; select count(*) into n from public.ride_trip_public('x'); reset role; if n <> 0 then raise exception 'PROOF_FAIL bad token returned a row'; end if;
  update public.ride_trip_shares set revoked_at = now() where token = t;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role; if n <> 0 then raise exception 'PROOF_FAIL revoked link returned a row'; end if;
  update public.ride_trip_shares set revoked_at = null where token = t;
  update public.ride_requests set booked_driver_id = drv2 where id = rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role; if n <> 0 then raise exception 'PROOF_FAIL old driver link returned a row'; end if;
  update public.ride_requests set booked_driver_id = drv where id = rid;
  begin update public.ride_requests set status = 'completed', started_at = coalesce(started_at, now()), completed_at = now() where id = rid; exception when others then raise exception 'PROOF_FAIL could not end the ride for the test: %', sqlerrm; end;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role; if n <> 0 then raise exception 'PROOF_FAIL ended ride returned a row'; end if;
  -- 7. grants
  if not has_function_privilege('anon','public.ride_trip_public(text)','execute') then raise exception 'PROOF_FAIL anon cannot read public'; end if;
  if has_function_privilege('anon','public.ride_trip_share_create(uuid)','execute') then raise exception 'PROOF_FAIL anon can create'; end if;
  raise exception 'PROOF_OK_ROLLBACK';
end $proof$;
