-- LIVE-SCHEMA ROLLED-BACK PROOF for 20261218330000-mycar3. One statement; it always ends in an exception, so nothing is kept.
do $proof$
declare
  A uuid := 'eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c'; B uuid := '22f15c21-2d4d-4d54-bea4-dfe546b22e7e'; V2 uuid := 'f319a52c-6e97-41da-984a-564cee2c31ed';
  passed int := 0; fails text := ''; msg text; st text; rid uuid; rid2 uuid; r record; rev1 int; fp text; res text;
  n1 int; n2 int; a1 int; a2 int; k1 uuid; k2 uuid; j jsonb; e jsonb; fpv text; base1 text;
begin
  execute $mig$-- OneRide "My car" forward repair of 20261218270000-mycar (already live). Build 20261218310000-mycar2 (COMBO2: no automatic car decisions).
-- Answers MAX-20261217-MYCAR-6D9D8142-HOLD:
--  3) photo grouping now lives on the check row (written by the edge function in the same insert), not on the vehicle
--  4) decisions pin a reviewed revision + vehicle fingerprint / check id, lock vehicle first then request/check, and replay returns the recorded decision
--  5) notification route is /rides/vehicle/
--  6) (MAX 88704E74) car decisions are terminal per check; ride_vehicle_check_settle() finalises an AI check, the check row and the vehicle verification in ONE transaction
-- Additive except: the two admin decide functions get new signatures (the old ones are dropped; no released client calls them).

-- 1) durable grouping + one-row-per-submission on the check
alter table public.ride_vehicle_checks
  add column if not exists photo_outside_count smallint check (photo_outside_count is null or photo_outside_count between 0 and 20),
  add column if not exists submission_key text;
create unique index if not exists ride_vehicle_checks_submission_uq
  on public.ride_vehicle_checks (vehicle_id, submission_key)
  where submission_key is not null and status <> 'error';
-- ride_vehicle_checks has column-level SELECT grants for the driver; the new columns are intentionally NOT granted
-- (admins read them through admin_ride_cars(), the edge function writes with the service role).

-- the old vehicle-level setter is dead (the guard trigger always restored the previous value); close it
revoke execute on function public.ride_car_photo_split_set(int) from authenticated;

-- 2) revision + fingerprint
create or replace function public.ride_vehicle_fp(p_make text, p_model text, p_year int, p_class text, p_lux boolean)
returns text language sql immutable set search_path to '' as $$
  select md5(public.ride_norm(p_make) || '|' || public.ride_norm(p_model) || '|' || coalesce(p_year::text,'') || '|' || coalesce(p_class,'') || '|' || coalesce(p_lux,false)::text)
$$;
revoke all on function public.ride_vehicle_fp(text,text,int,text,boolean) from public, anon, authenticated;

alter table public.ride_car_class_requests
  add column if not exists rev integer not null default 1,
  add column if not exists vehicle_fp text;

-- driver create/replace: vehicle row is locked first (same order as the admin decide functions)
create or replace function public.ride_car_class_request_create(p_to text, p_luxury boolean, p_reason text) returns uuid
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; rid uuid; rs text := btrim(coalesce(p_reason,'')); fp text;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_to is null or p_to not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  if char_length(rs) < 3 or char_length(rs) > 500 then raise exception 'Tell us why (3 to 500 characters).' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where owner_id = auth.uid() for update;
  if not found then raise exception 'Add your car first.' using errcode = '22023'; end if;
  if p_to = coalesce(v.confirmed_class,'regular') and coalesce(p_luxury, v.is_luxury) = v.is_luxury then
    raise exception 'That is already your car type.' using errcode = '22023';
  end if;
  fp := public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury);
  update public.ride_car_class_requests set to_class = p_to, to_luxury = p_luxury, reason = rs,
         from_class = coalesce(v.confirmed_class,'regular'), from_luxury = v.is_luxury, created_at = now(),
         rev = rev + 1, vehicle_fp = fp
   where vehicle_id = v.id and status = 'pending' returning id into rid;
  if rid is null then
    insert into public.ride_car_class_requests (vehicle_id, owner_id, from_class, from_luxury, to_class, to_luxury, reason, vehicle_fp)
    values (v.id, auth.uid(), coalesce(v.confirmed_class,'regular'), v.is_luxury, p_to, p_luxury, rs, fp) returning id into rid;
  end if;
  return rid;
end $$;

create or replace function public.ride_car_class_request_cancel() returns void
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform 1 from public.ride_vehicles where owner_id = auth.uid() for update;       -- vehicle first
  update public.ride_car_class_requests set status = 'cancelled', decided_at = now() where owner_id = auth.uid() and status = 'pending';
end $$;

-- a pending request about the old make/model/year is void the moment the car changes
create or replace function public.zz2_ride_vehicles_cancel_stale() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  update public.ride_car_class_requests set status = 'cancelled', decided_at = now(), decision_note = 'Car changed'
   where vehicle_id = new.id and status = 'pending';
  return null;
end $$;
revoke all on function public.zz2_ride_vehicles_cancel_stale() from public, anon, authenticated;
drop trigger if exists zz2_ride_vehicles_cancel_stale on public.ride_vehicles;
create trigger zz2_ride_vehicles_cancel_stale after update on public.ride_vehicles
  for each row when (public.ride_norm(old.make) is distinct from public.ride_norm(new.make)
                  or public.ride_norm(old.model) is distinct from public.ride_norm(new.model)
                  or old.year is distinct from new.year)
  execute function public.zz2_ride_vehicles_cancel_stale();

-- 3) admin reads: revision / fingerprint / check id and the durable grouping
create or replace function public.admin_ride_car_class_requests(p_scope text default 'pending') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('id', r.id, 'rev', r.rev, 'fp', public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury),
      'vehicle_id', r.vehicle_id, 'driver_id', r.owner_id,
      'driver_name', coalesce(p.full_name, 'Driver'), 'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'from_class', r.from_class, 'from_luxury', r.from_luxury, 'to_class', r.to_class, 'to_luxury', r.to_luxury,
      'reason', r.reason, 'status', r.status, 'created_at', r.created_at, 'decided_at', r.decided_at, 'decision_note', r.decision_note) x
    from public.ride_car_class_requests r join public.ride_vehicles v on v.id = r.vehicle_id
    left join public.profiles p on p.id = r.owner_id
    where (p_scope = 'all' or (p_scope = 'pending' and r.status = 'pending') or (p_scope = 'done' and r.status in ('approved','denied')))
    order by r.created_at desc limit 200) s), '[]'::jsonb);
end $$;

create or replace function public.admin_ride_cars(p_scope text default 'waiting') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('vehicle_id', v.id, 'driver_id', v.owner_id, 'driver_name', coalesce(p.full_name, 'Driver'),
      'fp', public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury),
      'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'class', v.confirmed_class, 'luxury', v.is_luxury, 'class_source', v.class_source, 'class_review', v.class_review,
      'verified_at', v.verified_at, 'created_at', v.created_at,
      'photo_outside_count', (select k.photo_outside_count from public.ride_vehicle_checks k where k.vehicle_id = v.id order by k.created_at desc limit 1),
      'check', (select jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'photos', to_jsonb(k.photos), 'created_at', k.created_at,
                  'reviewed_at', k.reviewed_at, 'photo_outside_count', k.photo_outside_count)
                from public.ride_vehicle_checks k where k.vehicle_id = v.id order by k.created_at desc limit 1)) x
    from public.ride_vehicles v left join public.profiles p on p.id = v.owner_id
    where (p_scope = 'all' or (p_scope = 'waiting' and (v.verified_at is null or v.class_review))
           or (p_scope = 'approved' and v.verified_at is not null))
    order by v.created_at desc limit 200) s), '[]'::jsonb);
end $$;

-- 4) decisions: pinned, ordered locks, idempotent
drop function if exists public.admin_ride_car_class_decide(uuid, boolean, text);
create or replace function public.admin_ride_car_class_decide(p_id uuid, p_approve boolean, p_note text default null, p_rev integer default null, p_fp text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare r public.ride_car_class_requests; v public.ride_vehicles; vid uuid; fp text;
        actor uuid := auth.uid(); nt text := nullif(left(btrim(coalesce(p_note,'')),500),'');
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select vehicle_id into vid from public.ride_car_class_requests where id = p_id;         -- unlocked peek to learn the vehicle
  if not found then raise exception 'Request not found.' using errcode = 'P0002'; end if;
  select * into v from public.ride_vehicles where id = vid for update;                    -- lock 1: vehicle
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  select * into r from public.ride_car_class_requests where id = p_id for update;         -- lock 2: request
  if not found then raise exception 'Request not found.' using errcode = 'P0002'; end if;
  if r.status <> 'pending' then return r.status; end if;                                  -- replay: recorded decision, no side effects
  fp := public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury);
  if p_rev is null or p_fp is null or p_rev <> r.rev or p_fp <> fp or (r.vehicle_fp is not null and r.vehicle_fp <> fp) then
    raise exception 'stale_request' using errcode = 'P0001';
  end if;
  if p_approve then
    perform public._ride_admin_vehicle_update(r.vehicle_id, r.to_class, r.to_luxury, 'admin', false, false, false);
  end if;
  update public.ride_car_class_requests set status = case when p_approve then 'approved' else 'denied' end,
         decided_at = now(), decided_by = actor, decision_note = nt where id = p_id;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (r.owner_id, 'oneride_car_type', case when p_approve then 'Car type updated' else 'Car type request answered' end,
          case when p_approve then 'Your car type is now ' || replace(r.to_class,'_',' ') || '.' else 'We kept your car type as it is.' || coalesce(' ' || nt,'') end,
          '/rides/vehicle/', jsonb_build_object('request_id', r.id, 'approved', p_approve));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_class_approve' else 'ride_car_class_deny' end, 'ride_car_class_requests:' || r.id::text,
          jsonb_build_object('vehicle_id', r.vehicle_id, 'from', r.from_class, 'to', r.to_class, 'to_luxury', r.to_luxury, 'rev', r.rev));
  return case when p_approve then 'approved' else 'denied' end;
end $$;

drop function if exists public.admin_ride_car_decide(uuid, boolean, text);
create or replace function public.admin_ride_car_decide(p_vehicle uuid, p_approve boolean, p_reason text default null, p_check uuid default null, p_fp text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; k public.ride_vehicle_checks; fp text; c record; lux boolean;
        actor uuid := auth.uid(); rs text := nullif(btrim(coalesce(p_reason,'')),'');
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into v from public.ride_vehicles where id = p_vehicle for update;              -- lock 1: vehicle
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  select * into k from public.ride_vehicle_checks where vehicle_id = v.id order by created_at desc limit 1 for update;   -- lock 2: newest check
  -- terminal replay (MAX 88704E74 block 1): once the matching newest check carries a recorded human decision, EVERY later attempt
  -- on that same check id, approve or reject, gets that recorded result. Nothing is written twice and an opposite decision cannot reverse it.
  -- A new decision needs a new review (a new upload = a new check id); an older check id still falls through to stale_request below.
  if k.id is not null and k.reviewed_by is not null and p_check is not distinct from k.id then
    return k.status;
  end if;
  fp := public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury);
  if p_fp is null or p_fp <> fp or p_check is distinct from k.id then
    raise exception 'stale_request' using errcode = 'P0001';                              -- a new upload / edit arrived after the admin opened it
  end if;
  if p_approve then
    if v.verified_at is not null then return 'approved'; end if;
    select * into c from public.ride_classify_car(v.make, v.model, v.year::int, null);
    lux := case when v.class_source = 'auto' then c.lux_eligible else v.is_luxury end;
    perform public._ride_admin_vehicle_update(v.id, null, lux, null, null, true, false);
    if k.id is not null then
      update public.ride_vehicle_checks set status = 'approved', reason = null, reviewed_by = actor, reviewed_at = now() where id = k.id;
    end if;
  else
    if rs is null or rs not in ('not_a_car','edited','same_photo','make_model','colour','plate_not_visible','plate_mismatch','need_inside_and_outside','too_many_attempts','other') then
      raise exception 'Pick a reason.' using errcode = '22023';
    end if;
    if k.id is null and v.verified_at is null then return 'rejected'; end if;             -- nothing to reject, nothing to repeat
    perform public._ride_admin_vehicle_update(v.id, null, null, null, null, false, true);
    if k.id is not null then
      update public.ride_vehicle_checks set status = 'rejected', reason = rs, reviewed_by = actor, reviewed_at = now() where id = k.id;
    end if;
  end if;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (v.owner_id, 'oneride_car_review', case when p_approve then 'Your car is approved' else 'Your car needs new photos' end,
          case when p_approve then 'You can drive with this car.' else 'Open My car to see what to fix.' end,
          '/rides/vehicle/', jsonb_build_object('vehicle_id', v.id, 'approved', p_approve, 'reason', rs, 'check_id', k.id));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_approve' else 'ride_car_reject' end, 'ride_vehicles:' || v.id::text,
          jsonb_build_object('class', v.confirmed_class, 'reason', rs, 'check_id', k.id));
  return case when p_approve then 'approved' else 'rejected' end;
end $$;

revoke all on function public.admin_ride_car_class_requests(text), public.admin_ride_cars(text),
  public.admin_ride_car_class_decide(uuid,boolean,text,integer,text), public.admin_ride_car_decide(uuid,boolean,text,uuid,text) from public, anon;
grant execute on function public.admin_ride_car_class_requests(text), public.admin_ride_cars(text),
  public.admin_ride_car_class_decide(uuid,boolean,text,integer,text), public.admin_ride_car_decide(uuid,boolean,text,uuid,text) to authenticated;
revoke all on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() from public, anon;
grant execute on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() to authenticated;

-- 6) COMBO2: car photo submissions are stored and WAIT FOR A PERSON. Nothing automatic can approve, reject or verify a car.
--    (MAX 4th hold of the settle-authority race class: the racing part is removed instead of patched again.)
--    ride_vehicle_check_settle() is called only by the edge function (service role) and can write exactly one kind of row: a needs_review check.
--    Under ONE lock on the vehicle row (same order as the admin decisions):
--      (a) replay a recorded same-key submission, (b) refuse a car that changed while the call was in flight,
--      (c) a verified car is never touched; a submission that started before the authoritative state changed (a person decided, a newer
--          check landed, the car was verified) is SUPERSEDED: nothing is written, nothing is notified, nothing reopens; the canonical
--          check id/status comes back with superseded=true,
--      (d) otherwise insert the check and queue the review alert in this same transaction (keyed by check id; no duplicate on replay).
--    Only a person (admin_ride_car_decide) changes verified_at or a check to approved/rejected, and it is pinned to the newest check id,
--    so approving or rejecting an older, superseded check id is refused with stale_request.
-- ride_vehicle_check_state(): token of the authoritative state (newest non-error check id, its status, whether a person decided it, whether the car is verified).
create or replace function public.ride_vehicle_check_state(p_vehicle uuid) returns text
language sql stable security definer set search_path to '' as $$
  select coalesce((select k.id::text || ':' || k.status || ':' || (k.reviewed_by is not null)::text
                     from public.ride_vehicle_checks k where k.vehicle_id = p_vehicle and k.status <> 'error'
                    order by k.created_at desc, k.id desc limit 1), '-')
         || ':' || coalesce((select (v.verified_at is not null)::text from public.ride_vehicles v where v.id = p_vehicle), 'x')
$$;
revoke all on function public.ride_vehicle_check_state(uuid) from public, anon, authenticated;

drop function if exists public.ride_vehicle_check_settle(uuid,text,text[],smallint,integer,text,text,text,text,text,text,jsonb);
create or replace function public.ride_vehicle_check_settle(
  p_vehicle uuid, p_key text, p_photos text[], p_outside smallint,
  p_year integer, p_make text, p_model text, p_colour text, p_plate text,
  p_status text, p_reason text, p_verdict jsonb, p_base text default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; k public.ride_vehicle_checks; cid uuid;
begin
  if p_status is distinct from 'needs_review' then raise exception 'bad_status' using errcode = '22023'; end if;   -- no automatic approval or rejection exists
  select * into v from public.ride_vehicles where id = p_vehicle for update;               -- lock 1: vehicle (same order as the admin decisions)
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  if p_key is not null then                                                                -- (a) terminal replay of a recorded submission
    select * into k from public.ride_vehicle_checks where vehicle_id = v.id and submission_key = p_key and status <> 'error' limit 1;
    if found then return jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'replay', true); end if;
  end if;
  if v.year is distinct from p_year::smallint or v.make is distinct from p_make or v.model is distinct from p_model
     or v.colour is distinct from p_colour or v.plate is distinct from p_plate then       -- (b)
    insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, reason, verdict, photo_outside_count, submission_key)
    values (v.id, v.owner_id, p_photos, p_year, p_make, p_model, p_colour, p_plate, 'error', 'car_changed', jsonb_build_object('error', 'car_changed'), p_outside, p_key)
    returning id into cid;
    return jsonb_build_object('id', cid, 'status', 'error', 'reason', 'car_changed', 'replay', false);
  end if;
  select * into k from public.ride_vehicle_checks where vehicle_id = v.id and status <> 'error' order by created_at desc, id desc limit 1;
  if v.verified_at is not null then                                                        -- (c) a verified car is never touched by a submission
    if k.id is not null then
      return jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'replay', false, 'superseded', true);
    end if;
    return jsonb_build_object('id', null, 'status', 'approved', 'reason', 'already_verified', 'replay', false, 'superseded', true);
  end if;
  if p_base is null or public.ride_vehicle_check_state(v.id) is distinct from p_base then
    -- the authoritative state moved after this submission started (a person decided, or a newer check landed): the canonical row answers
    if k.id is not null then
      return jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'replay', false, 'superseded', true);
    end if;
    return jsonb_build_object('id', null, 'status', 'error', 'reason', 'state_changed', 'replay', false);     -- nothing to answer with: retry
  end if;
  insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, reason, verdict, photo_outside_count, submission_key)
  values (v.id, v.owner_id, p_photos, p_year, p_make, p_model, p_colour, p_plate, 'needs_review', p_reason, p_verdict, p_outside, p_key)
  returning id into cid;
  -- the alert is part of the settlement: it commits with the check or the whole call rolls back and the same key retries. Keyed by check id.
  insert into public.ops_alerts (source, code, severity, message, context)
  select 'oneride', 'ride_vehicle_review', 'warn',
         'OneRide: new car photos to review — ' || p_year || ' ' || p_make || ' ' || p_model,
         jsonb_build_object('check', cid, 'vehicle', v.id, 'owner', v.owner_id)
   where not exists (select 1 from public.ops_alerts a where a.code = 'ride_vehicle_review' and a.context->>'check' = cid::text);
  return jsonb_build_object('id', cid, 'status', 'needs_review', 'reason', p_reason, 'replay', false);
end $$;
revoke all on function public.ride_vehicle_check_settle(uuid,text,text[],smallint,integer,text,text,text,text,text,text,jsonb,text) from public, anon, authenticated;
do $g$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.ride_vehicle_check_settle(uuid,text,text[],smallint,integer,text,text,text,text,text,text,jsonb,text) to service_role;
  grant execute on function public.ride_vehicle_check_state(uuid) to service_role;
end if; end $g$;

-- 7) notifications already written with the old route (none expected) point at the canonical one
update public.notifications set action_url = '/rides/vehicle/' where action_url = '/oneride/vehicle';
$mig$;
  passed := passed + 1;   -- migration applies on the live schema

  -- ===== driver B creates / replaces =====
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', B), true); perform set_config('request.jwt.claim.sub', B::text, true);
  rid := public.ride_car_class_request_create('comfort', null, 'wrong type');
  select rev, vehicle_fp into r from public.ride_car_class_requests where id = rid;
  passed := passed + 1; if not (r.rev = 1 and r.vehicle_fp is not null) then fails := fails || ' [create rev/fp]'; end if;
  rid2 := public.ride_car_class_request_create('van', null, 'it seats eight');
  select rev into r from public.ride_car_class_requests where id = rid;
  select count(*) into n1 from public.ride_car_class_requests where vehicle_id = V2 and status = 'pending';
  passed := passed + 1; if not (rid2 = rid and r.rev = 2 and n1 = 1) then fails := fails || ' [replace rev2 one pending]'; end if;

  -- ===== admin lists + pinned decide =====
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  j := public.admin_ride_car_class_requests('pending');
  select (x->>'rev')::int, x->>'fp' into rev1, fp from jsonb_array_elements(j) x where x->>'id' = rid::text;
  passed := passed + 1; if not (rev1 = 2 and fp is not null) then fails := fails || ' [list rev/fp]'; end if;
  msg := null; begin perform public.admin_ride_car_class_decide(rid, true, null, 1, fp); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [old rev rejected: ' || coalesce(msg,'no error') || ']'; end if;
  msg := null; begin perform public.admin_ride_car_class_decide(rid, true, null, 2, 'deadbeef'); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [old fp rejected]'; end if;
  msg := null; begin perform public.admin_ride_car_class_decide(rid, true, null, null, null); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [no pins rejected]'; end if;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', B), true); perform set_config('request.jwt.claim.sub', B::text, true);
  msg := null; begin perform public.admin_ride_car_class_decide(rid, true, null, 2, fp); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'Admins only.' then fails := fails || ' [non-admin refused]'; end if;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  res := public.admin_ride_car_class_decide(rid, true, 'ok', 2, fp);
  select confirmed_class, class_source into r from public.ride_vehicles where id = V2;
  select count(*) into n1 from public.notifications where user_id = B and type = 'oneride_car_type';
  select count(*) into a1 from public.admin_audit_log where resource = 'ride_car_class_requests:' || rid::text;
  passed := passed + 1; if not (res = 'approved' and r.confirmed_class = 'van' and r.class_source = 'admin' and n1 = 1 and a1 = 1) then fails := fails || ' [approve once]'; end if;
  res := public.admin_ride_car_class_decide(rid, true, 'ok', 2, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_type';
  select count(*) into a2 from public.admin_audit_log where resource = 'ride_car_class_requests:' || rid::text;
  passed := passed + 1; if not (res = 'approved' and n2 = 1 and a2 = 1) then fails := fails || ' [replay approve no dupes]'; end if;
  res := public.admin_ride_car_class_decide(rid, false, 'no', 2, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_type';
  passed := passed + 1; if not (res = 'approved' and n2 = 1) then fails := fails || ' [late deny returns recorded decision]'; end if;
  select count(*) into n1 from public.notifications where action_url = '/oneride/vehicle';
  passed := passed + 1; if n1 <> 0 then fails := fails || ' [old notification route]'; end if;

  -- ===== car edit voids a pending request (client write path) =====
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', B), true); perform set_config('request.jwt.claim.sub', B::text, true);
  rid := public.ride_car_class_request_create('regular', null, 'back to regular');
  update public.ride_vehicles set model = '4Runner TRD' where id = V2;
  select status, decision_note into r from public.ride_car_class_requests where id = rid;
  passed := passed + 1; if not (r.status = 'cancelled' and r.decision_note = 'Car changed') then fails := fails || ' [car edit cancels pending request: ' || coalesce(r.status,'?') || ']'; end if;
  update public.ride_vehicles set model = '4Runner' where id = V2;

  -- ===== class change by admin makes older pins stale =====
  rid := public.ride_car_class_request_create('comfort', null, 'comfort please');
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  j := public.admin_ride_car_class_requests('pending');
  select (x->>'rev')::int, x->>'fp' into rev1, fp from jsonb_array_elements(j) x where x->>'id' = rid::text;
  perform public.admin_ride_vehicle_set_class(V2, 'small_suv', false, false);
  msg := null; begin perform public.admin_ride_car_class_decide(rid, true, null, rev1, fp); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [vehicle changed after listing]'; end if;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', B), true); perform set_config('request.jwt.claim.sub', B::text, true);
  perform public.ride_car_class_request_cancel(); perform public.ride_car_class_request_cancel();
  select status into st from public.ride_car_class_requests where id = rid;
  passed := passed + 1; if st <> 'cancelled' then fails := fails || ' [cancel idempotent]'; end if;

  -- ===== car approvals: grouping on the check, pinned check id, one decision =====
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, photo_outside_count, submission_key, created_at)
    select id, owner_id, array['p1','p2','p3','p4','p5','p6','p7'], year, make, model, colour, plate, 'needs_review', 3, 'a', now() - interval '1 hour'
    from public.ride_vehicles where id = V2 returning id into k1;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  j := public.admin_ride_cars('all');
  select x into e from jsonb_array_elements(j) x where x->>'vehicle_id' = V2::text;
  fp := e->>'fp';
  passed := passed + 1; if not ((e->>'photo_outside_count')::int = 3 and (e->'check'->>'photo_outside_count')::int = 3 and (e->'check'->>'id') = k1::text and fp is not null) then fails := fails || ' [admin list grouping/check/fp]'; end if;
  msg := null; begin perform public.admin_ride_car_decide(V2, false, 'colour', null, fp); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [null check pin stale]'; end if;
  res := public.admin_ride_car_decide(V2, false, 'colour', k1, fp);
  select count(*) into n1 from public.notifications where user_id = B and type = 'oneride_car_review';
  select count(*) into a1 from public.admin_audit_log where resource = 'ride_vehicles:' || V2::text and action = 'ride_car_reject';
  select status, reviewed_by into r from public.ride_vehicle_checks where id = k1;
  passed := passed + 1; if not (res = 'rejected' and n1 = 1 and a1 = 1 and r.status = 'rejected' and r.reviewed_by = A) then fails := fails || ' [reject once]'; end if;
  res := public.admin_ride_car_decide(V2, false, 'colour', k1, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_review';
  select count(*) into a2 from public.admin_audit_log where resource = 'ride_vehicles:' || V2::text and action = 'ride_car_reject';
  passed := passed + 1; if not (res = 'rejected' and n2 = 1 and a2 = 1) then fails := fails || ' [repeat reject: one notice, one audit row]'; end if;
  -- terminal: the opposite attempt on the SAME decided check returns the recorded result, writes nothing, does not verify the car
  res := public.admin_ride_car_decide(V2, true, null, k1, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_review';
  select count(*) into a2 from public.admin_audit_log where resource = 'ride_vehicles:' || V2::text and action in ('ride_car_approve','ride_car_reject');
  select status, reviewed_by into r from public.ride_vehicle_checks where id = k1;
  passed := passed + 1; if not (res = 'rejected' and n2 = 1 and a2 = 1 and r.status = 'rejected' and (select verified_at is null from public.ride_vehicles where id = V2)) then fails := fails || ' [late approve returns recorded reject, no reversal]'; end if;
  -- genuinely new upload = new review
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, photo_outside_count, submission_key, created_at)
    select id, owner_id, array['q1','q2','q3','q4','q5','q6','q7'], year, make, model, colour, plate, 'needs_review', 4, 'b', now()
    from public.ride_vehicles where id = V2 returning id into k2;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  msg := null; begin perform public.admin_ride_car_decide(V2, true, null, k1, fp); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [old check pin stale after new upload]'; end if;
  res := public.admin_ride_car_decide(V2, true, null, k2, fp);
  select verified_at is not null as ver into r from public.ride_vehicles where id = V2;
  select count(*) into n1 from public.notifications where user_id = B and type = 'oneride_car_review';
  passed := passed + 1; if not (res = 'approved' and r.ver and n1 = 2) then fails := fails || ' [approve new check]'; end if;
  res := public.admin_ride_car_decide(V2, true, null, k2, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_review';
  passed := passed + 1; if not (res = 'approved' and n2 = 2) then fails := fails || ' [repeat approve one notice]'; end if;
  res := public.admin_ride_car_decide(V2, false, 'colour', k2, fp);
  select count(*) into n2 from public.notifications where user_id = B and type = 'oneride_car_review';
  select count(*) into a2 from public.admin_audit_log where resource = 'ride_vehicles:' || V2::text and action in ('ride_car_approve','ride_car_reject');
  select status into st from public.ride_vehicle_checks where id = k2;
  passed := passed + 1; if not (res = 'approved' and n2 = 2 and a2 = 2 and st = 'approved' and (select verified_at is not null from public.ride_vehicles where id = V2)) then fails := fails || ' [late reject returns recorded approve, no reversal]'; end if;
  select count(*) into n1 from public.notifications where action_url = '/oneride/vehicle';
  passed := passed + 1; if n1 <> 0 then fails := fails || ' [old route in review notices]'; end if;

  -- ===== submission uniqueness (edge function dedupe backstop) =====
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  msg := null;
  begin
    insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, submission_key)
      select id, owner_id, array['q1'], year, make, model, colour, plate, 'needs_review', 'b' from public.ride_vehicles where id = V2;
  exception when unique_violation then msg := 'unique'; end;
  passed := passed + 1; if msg is distinct from 'unique' then fails := fails || ' [duplicate submission blocked]'; end if;
  insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, submission_key)
    select id, owner_id, array['q1'], year, make, model, colour, plate, 'error', 'e' from public.ride_vehicles where id = V2;
  insert into public.ride_vehicle_checks (vehicle_id, owner_id, photos, year, make, model, colour, plate, status, submission_key)
    select id, owner_id, array['q1'], year, make, model, colour, plate, 'error', 'e' from public.ride_vehicles where id = V2;
  passed := passed + 1;   -- error rows may repeat

  -- ===== COMBO2: nothing automatic decides a car. settle writes ONLY needs_review; a person verifies/rejects; older check ids are refused =====
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  update public.ride_vehicles set verified_at = null where id = V2;
  delete from public.ride_vehicle_checks where vehicle_id = V2;
  delete from public.ops_alerts where code = 'ride_vehicle_review' and context->>'vehicle' = V2::text;
  base1 := public.ride_vehicle_check_state(V2);
  msg := null; begin perform public.ride_vehicle_check_settle(V2, 'x-ap', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'approved', null, '{}'::jsonb, public.ride_vehicle_check_state(V2)); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'bad_status' or (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) <> 0 or (select verified_at is not null from public.ride_vehicles where id = V2) then fails := fails || ' [settle refuses approved: ' || coalesce(msg,'accepted') || ']'; end if;
  msg := null; begin perform public.ride_vehicle_check_settle(V2, 'x-rj', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'rejected', 'other', '{}'::jsonb, public.ride_vehicle_check_state(V2)); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'bad_status' or (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) <> 0 then fails := fails || ' [settle refuses rejected: ' || coalesce(msg,'accepted') || ']'; end if;
  msg := null; begin perform public.ride_vehicle_check_settle(V2, 'x-wd', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'weird', null, '{}'::jsonb, public.ride_vehicle_check_state(V2)); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'bad_status' then fails := fails || ' [settle bad status refused]'; end if;
  j := public.ride_vehicle_check_settle(V2, 'k-ok', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, base1);
  passed := passed + 1; if not ((j->>'status') = 'needs_review' and (j->>'replay') = 'false' and (j->>'superseded') is null and (select verified_at is null from public.ride_vehicles where id = V2) and (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) = 1 and (select count(*) from public.ops_alerts where code = 'ride_vehicle_review' and context->>'check' = (j->>'id')) = 1) then fails := fails || ' [plain submission: one needs_review check + one alert, car unverified]'; end if;
  e := public.ride_vehicle_check_settle(V2, 'k-ok', array['z'], 0::smallint, 1, 'x', 'y', 'z', 'w', 'needs_review', 'human_review', '{}'::jsonb, public.ride_vehicle_check_state(V2));
  passed := passed + 1; if not ((e->>'id') = (j->>'id') and (e->>'replay') = 'true' and (select count(*) from public.ops_alerts where code = 'ride_vehicle_review' and context->>'vehicle' = V2::text) = 1) then fails := fails || ' [same-key replay: same id, no second alert]'; end if;
  e := public.ride_vehicle_check_settle(V2, 'k-two', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, base1);
  passed := passed + 1; if not ((e->>'superseded') = 'true' and (e->>'id') = (j->>'id') and (e->>'status') = 'needs_review' and (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) = 1) then fails := fails || ' [second submission from the same start state is superseded by the canonical row]'; end if;
  e := public.ride_vehicle_check_settle(V2, 'k-edit', array['a','b','c'], 1::smallint, 1999, 'Old', 'Car', 'Red', 'ZZZ000', 'needs_review', 'human_review', '{}'::jsonb, public.ride_vehicle_check_state(V2));
  passed := passed + 1; if not ((e->>'status') = 'error' and (e->>'reason') = 'car_changed' and (select verified_at is null from public.ride_vehicles where id = V2)) then fails := fails || ' [settle refuses a car edited mid-check]'; end if;
  e := public.ride_vehicle_check_settle(V2, 'k-null', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, null);
  passed := passed + 1; if not ((e->>'superseded') = 'true' or (e->>'status') = 'error') or (select count(*) from public.ride_vehicle_checks where submission_key = 'k-null') <> 0 then fails := fails || ' [null state token writes nothing]'; end if;
  set local role authenticated;
  msg := null; begin perform public.ride_vehicle_check_settle(V2, 'k-x', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, base1); exception when others then msg := sqlstate; end;
  reset role;
  passed := passed + 1; if msg is distinct from '42501' then fails := fails || ' [settle closed to drivers: ' || coalesce(msg,'callable') || ']'; end if;

  -- MAX COMBO-B4CC1A11 scenario: pending check P; older submission A holds its token; a person rejects P; newer submission B commits; A finishes LAST
  update public.ride_vehicles set verified_at = null where id = V2;
  delete from public.ride_vehicle_checks where vehicle_id = V2;
  delete from public.ops_alerts where code = 'ride_vehicle_review' and context->>'vehicle' = V2::text;
  insert into public.ride_vehicle_checks (id, vehicle_id, owner_id, photos, year, make, model, colour, plate, status, submission_key, created_at)
    select '99999999-9999-9999-9999-999999999999', id, owner_id, array['a','b','c'], year, make, model, colour, plate, 'needs_review', 'p0', now() - interval '30 minutes' from public.ride_vehicles where id = V2;
  base1 := public.ride_vehicle_check_state(V2);                                   -- A started here
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  select public.ride_vehicle_fp(make, model, year::int, confirmed_class, is_luxury) into fpv from public.ride_vehicles where id = V2;
  res := public.admin_ride_car_decide(V2, false, 'colour', '99999999-9999-9999-9999-999999999999', fpv);
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  j := public.ride_vehicle_check_settle(V2, 'sc-b', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, public.ride_vehicle_check_state(V2));                                                                       -- B started after the rejection and commits needs_review
  e := public.ride_vehicle_check_settle(V2, 'sc-a', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, base1);                                                                       -- A finishes last
  passed := passed + 1; if not (res = 'rejected' and (j->>'status') = 'needs_review' and (e->>'superseded') = 'true' and (e->>'id') = (j->>'id') and (e->>'status') = 'needs_review') then fails := fails || ' [A finishing last is superseded by B]'; end if;
  passed := passed + 1; if (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) <> 2 or (select verified_at is not null from public.ride_vehicles where id = V2) or (select count(*) from public.ride_vehicle_checks where submission_key = 'sc-a') <> 0 or (select count(*) from public.ops_alerts where code = 'ride_vehicle_review' and context->>'vehicle' = V2::text) <> 1 then fails := fails || ' [scenario: P and B only, car never verified, one alert]'; end if;
  -- approving or rejecting the OLD check id is refused; the newest works and is the only way a car gets verified
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', A), true); perform set_config('request.jwt.claim.sub', A::text, true);
  msg := null; begin perform public.admin_ride_car_decide(V2, true, null, '99999999-9999-9999-9999-999999999999', fpv); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [approve old check id refused: ' || coalesce(msg,'accepted') || ']'; end if;
  msg := null; begin perform public.admin_ride_car_decide(V2, false, 'colour', '99999999-9999-9999-9999-999999999999', fpv); exception when others then msg := sqlerrm; end;
  passed := passed + 1; if msg is distinct from 'stale_request' then fails := fails || ' [reject old check id refused: ' || coalesce(msg,'accepted') || ']'; end if;
  res := public.admin_ride_car_decide(V2, true, null, (j->>'id')::uuid, fpv);
  passed := passed + 1; if not (res = 'approved' and (select verified_at is not null from public.ride_vehicles where id = V2)) then fails := fails || ' [a person approves the newest check]'; end if;
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  e := public.ride_vehicle_check_settle(V2, 'sc-late', array['a','b','c'], 1::smallint, (select year from public.ride_vehicles where id = V2), (select make from public.ride_vehicles where id = V2), (select model from public.ride_vehicles where id = V2), (select colour from public.ride_vehicles where id = V2), (select plate from public.ride_vehicles where id = V2), 'needs_review', 'human_review', '{}'::jsonb, base1);
  passed := passed + 1; if not ((e->>'superseded') = 'true' and (e->>'status') = 'approved' and (select count(*) from public.ride_vehicle_checks where vehicle_id = V2) = 2 and (select verified_at is not null from public.ride_vehicles where id = V2)) then fails := fails || ' [a submission after a person approved never touches the car]'; end if;

  -- ===== privileges =====
  set local role authenticated;
  msg := null; begin perform public.ride_car_photo_split_set(3); exception when others then msg := sqlstate; end;
  reset role;
  passed := passed + 1; if msg is distinct from '42501' then fails := fails || ' [old split setter closed: ' || coalesce(msg,'callable') || ']'; end if;
  set local role authenticated;
  msg := null; begin perform photo_outside_count from public.ride_vehicle_checks limit 1; exception when others then msg := sqlstate; end;
  reset role;
  passed := passed + 1; if msg is distinct from '42501' then fails := fails || ' [new check columns not granted to drivers: ' || coalesce(msg,'readable') || ']'; end if;
  select count(*) into n1 from pg_trigger where tgname in ('zz2_ride_vehicles_cancel_stale','zz_ride_vehicles_classify') and not tgisinternal;
  passed := passed + 1; if n1 <> 2 then fails := fails || ' [triggers present]'; end if;

  raise exception 'PROOF_RESULT passed=% fails=[%]', passed, fails;
end
$proof$;
