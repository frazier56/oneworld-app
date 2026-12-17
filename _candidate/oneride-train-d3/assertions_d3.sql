do $proof$
declare
  rid uuid; rider uuid; drv uuid; stranger uuid := gen_random_uuid(); n int; t text; t2 text; td text; r record; bogus text := repeat('ab',32);
begin
  select id, rider_id, booked_driver_id into rid, rider, drv from public.ride_requests where status='booked' limit 1;
  if rid is null then raise exception 'PROOF_FAIL no booked ride to test with'; end if;
  if to_regclass('public.ride_trip_shares') is null then raise exception 'PROOF_FAIL table'; end if;
  if not (select relrowsecurity from pg_class where oid='public.ride_trip_shares'::regclass) then raise exception 'PROOF_FAIL rls off'; end if;
  select count(*) into n from pg_policy where polrelid='public.ride_trip_shares'::regclass;
  if n <> 0 then raise exception 'PROOF_FAIL unexpected policies %', n; end if;
  select count(*) into n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public'
    and proname in ('ride_trip_share_create','ride_trip_share_get','ride_trip_share_revoke','ride_trip_public','ride_trip_share_purge');
  if n <> 5 then raise exception 'PROOF_FAIL functions %', n; end if;
  -- nobody reads the table directly
  set local role anon;
  begin perform 1 from public.ride_trip_shares; reset role; raise exception 'PROOF_FAIL anon reads table';
  exception when insufficient_privilege then reset role; end;
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  begin perform 1 from public.ride_trip_shares; reset role; raise exception 'PROOF_FAIL signed-in reads table';
  exception when insufficient_privilege then reset role; end;
  -- anon cannot call the owner functions
  set local role anon;
  begin perform public.ride_trip_share_create(rid); reset role; raise exception 'PROOF_FAIL anon create';
  exception when insufficient_privilege then reset role; end;
  -- stranger refused
  perform set_config('request.jwt.claims', json_build_object('sub', stranger, 'role','authenticated')::text, true);
  set local role authenticated;
  begin perform public.ride_trip_share_create(rid); reset role; raise exception 'PROOF_FAIL stranger create';
  exception when sqlstate '42501' then reset role; end;
  set local role authenticated;
  begin perform public.ride_trip_share_get(rid); reset role; raise exception 'PROOF_FAIL stranger get';
  exception when sqlstate '42501' then reset role; end;
  set local role authenticated;
  begin perform public.ride_trip_share_revoke(rid); reset role; raise exception 'PROOF_FAIL stranger revoke';
  exception when sqlstate '42501' then reset role; end;
  -- rider creates; same token on a second call; get returns it
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated;
  t := public.ride_trip_share_create(rid); t2 := public.ride_trip_share_create(rid);
  if t !~ '^[0-9a-f]{64}$' then reset role; raise exception 'PROOF_FAIL token shape %', t; end if;
  if t2 <> t then reset role; raise exception 'PROOF_FAIL not reused'; end if;
  if public.ride_trip_share_get(rid) <> t then reset role; raise exception 'PROOF_FAIL get'; end if;
  reset role;
  -- anon reads by token: whitelist columns only
  set local role anon;
  select count(*) into n from public.ride_trip_public(t); if n <> 0 then reset role; raise exception 'PROOF_FAIL answers while sharing is off (no state row) % rows', n; end if;
  reset role;
  delete from public.ride_location_sharing where ride_id=rid;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at) values (rid, coalesce(drv, rider), true, now());
  set local role anon;
  select count(*) into n from public.ride_trip_public(t); if n <> 1 then reset role; raise exception 'PROOF_FAIL anon read % rows', n; end if;
  select * into r from public.ride_trip_public(t);
  reset role;
  if r.driver_first like '% %' then raise exception 'PROOF_FAIL driver name not first-name only'; end if;
  if r.lat is not null then raise exception 'PROOF_FAIL dot without location row'; end if;
  -- live dot appears once a location row exists
  insert into public.ride_driver_location (ride_id, driver_id, lat, lng) values (rid, coalesce(drv, rider), 6.21, -75.57);
  set local role anon; select * into r from public.ride_trip_public(t); reset role;
  if r.lat is null or r.status <> 'booked' or r.ended then raise exception 'PROOF_FAIL live dot'; end if;
  update public.ride_location_sharing set sharing=false where ride_id=rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers after Stop'; end if;
  update public.ride_location_sharing set sharing=true, driver_id=stranger where ride_id=rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers for another driver state'; end if;
  update public.ride_location_sharing set driver_id=coalesce(drv, rider) where ride_id=rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 1 then raise exception 'PROOF_FAIL not back after sharing on'; end if;
  -- the function's output columns are exactly the whitelist (no phone/email/rider/payment/pickup)
  select count(*) into n from pg_proc p, unnest(p.proargnames) a where p.proname='ride_trip_public' and a ~* '(phone|email|rider|pay|pickup|amount|stripe|price)';
  if n <> 0 then raise exception 'PROOF_FAIL non-whitelisted output column'; end if;
  -- wrong / malformed / null tokens: zero rows
  set local role anon;
  select count(*) into n from public.ride_trip_public(bogus); if n <> 0 then reset role; raise exception 'PROOF_FAIL bogus token'; end if;
  select count(*) into n from public.ride_trip_public('x'); if n <> 0 then reset role; raise exception 'PROOF_FAIL malformed token'; end if;
  select count(*) into n from public.ride_trip_public(upper(t)); if n <> 0 then reset role; raise exception 'PROOF_FAIL uppercase token'; end if;
  select count(*) into n from public.ride_trip_public(null); if n <> 0 then reset role; raise exception 'PROOF_FAIL null token'; end if;
  reset role;
  -- rider turns the link off
  perform set_config('request.jwt.claims', json_build_object('sub', rider, 'role','authenticated')::text, true);
  set local role authenticated; n := public.ride_trip_share_revoke(rid); reset role;
  if n < 1 then raise exception 'PROOF_FAIL revoke count %', n; end if;
  set local role anon; select count(*) into n from public.ride_trip_public(t); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL revoked link still answers'; end if;
  set local role authenticated; t2 := public.ride_trip_share_create(rid); reset role;
  if t2 = t then raise exception 'PROOF_FAIL token reused after revoke'; end if;
  set local role anon; select count(*) into n from public.ride_trip_public(t2); reset role;
  if n <> 1 then raise exception 'PROOF_FAIL new link not live'; end if;
  update public.ride_requests set status='cancelled', cancelled_at=now() where id=rid;
  select count(*) into n from public.ride_driver_location where ride_id=rid; if n <> 0 then raise exception 'PROOF_FAIL location kept after cancel'; end if;
  select count(*) into n from public.ride_location_sharing where ride_id=rid and sharing; if n <> 0 then raise exception 'PROOF_FAIL sharing still on after cancel'; end if;
  set local role anon; select count(*) into n from public.ride_trip_public(t2); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers after cancel'; end if;
  update public.ride_location_sharing set sharing=true where ride_id=rid;
  set local role anon; select count(*) into n from public.ride_trip_public(t2); reset role;
  if n <> 0 then raise exception 'PROOF_FAIL answers on cancelled ride with sharing on'; end if;
  -- cannot create on an ended ride
  set local role authenticated;
  begin perform public.ride_trip_share_create(rid); reset role; raise exception 'PROOF_FAIL create on ended ride';
  exception when sqlstate '55000' then reset role; end;
  raise exception 'PROOF_OK_ROLLBACK';
end $proof$;
