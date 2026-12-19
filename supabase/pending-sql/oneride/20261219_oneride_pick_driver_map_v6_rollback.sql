-- PICKDRIVER-WEB6 DB V6 ROLLBACK: restore the exact V5 definitions, then drop the V6 table and helpers. Safe at any time; V5 receipts are untouched.
begin;
create or replace function public.ride_request_create_preferred(p_op uuid, p_ref uuid, p_pickup jsonb, p_stops jsonb, p_dropoff jsonb,
  p_pickup_at timestamptz, p_note text, p_price_mode text, p_offer numeric, p_currency text, p_text text default null,
  p_class text default 'regular', p_luxury boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); fp text; o public.ride_request_ops; r public.ride_driver_map_ref; d uuid; rid uuid; b text; s public.ride_map_settings;
        su timestamptz; pm public.ride_map_markets; v_class text := coalesce(nullif(btrim(p_class), ''), 'regular'); v_lux boolean := coalesce(p_luxury, false);
        vc text; vl boolean; has12 boolean;
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  if p_op is null or p_ref is null then raise exception 'bad_input' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || ':' || p_op::text, 0));          -- 1. per-(rider, op) lock FIRST
  fp := public.ride_map_draft_fp(p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, p_text, v_class, v_lux);
  -- 2. a COMPLETED operation is answered before the flag, the reference or any availability check, comparing the RECORDED ref and the canonical draft
  select * into o from public.ride_request_ops where rider_id = u and op_id = p_op;
  if found then
    if o.ref is distinct from p_ref or o.fingerprint <> fp then return jsonb_build_object('ok', false, 'reason', 'op_conflict'); end if;
    return jsonb_build_object('ok', true, 'request_id', o.request_id, 'replayed', true);
  end if;
  select * into s from public.ride_map_settings;
  if not s.enabled then return jsonb_build_object('ok', false, 'reason', 'disabled'); end if;
  if v_class not in ('regular','comfort','small_suv','large_suv','van') then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  if (p_pickup->>'lat') is null or (p_pickup->>'lng') is null then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  -- 3. lock order is driver-first (same as Start/Stop/Beat/consent): peek the driver, take the driver lock, THEN hold the selection row
  select driver_id into d from public.ride_driver_map_ref where ref = p_ref and rider_id = u;
  if d is null then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  perform public.ride_map_driver_lock(d);
  select * into r from public.ride_driver_map_ref where ref = p_ref and rider_id = u for update;   -- HOLD
  if r.consumed_at is not null then return jsonb_build_object('ok', false, 'reason', 'selection_used'); end if;
  if r.revoked_at is not null or r.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  su := public.ride_driver_map_discoverable(u, r.driver_id, r.lease_id, r.generation, r.market_id, r.country, r.scope, r.radius_m, r.pickup_lat, r.pickup_lng, r.expires_at);
  if su is null then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  -- the validated pickup market and bucket must still be the ones the selection was issued for
  b := md5(s.salt::text || u::text || round(((p_pickup->>'lat')::numeric), 2)::text || ',' || round(((p_pickup->>'lng')::numeric), 2)::text);
  pm := public.ride_map_market_for((p_pickup->>'lat')::double precision, (p_pickup->>'lng')::double precision);
  if b <> r.pickup_bucket or pm.id is null or pm.id <> r.market_id then return jsonb_build_object('ok', false, 'reason', 'pickup_changed'); end if;
  if exists (select 1 from public.ride_requests q where q.booked_driver_id = r.driver_id and q.status in ('booked','started','in_progress')) then
    return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  -- the request class/luxury must be the class of the car the driver has bound to the lease (price is set by the driver's car)
  select coalesce(nullif(v.confirmed_class, ''), nullif(v.suggested_class, ''), 'regular'), coalesce(v.is_luxury, false) into vc, vl
    from public.ride_driver_map_lease l join public.ride_vehicles v on v.id = l.vehicle_id where l.driver_id = r.driver_id;
  if vc is distinct from v_class or vl is distinct from v_lux then return jsonb_build_object('ok', false, 'reason', 'class_changed'); end if;
  has12 := to_regprocedure('public.ride_request_create(jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,uuid[],text,text,boolean)') is not null;
  if has12 then
    execute 'select public.ride_request_create($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)' into rid
      using p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, array[r.driver_id], p_text, v_class, v_lux;
  elsif v_class = 'regular' and not v_lux then
    rid := public.ride_request_create(p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, array[r.driver_id], p_text);
  else
    return jsonb_build_object('ok', false, 'reason', 'class_unsupported');
  end if;
  insert into public.ride_request_ops(rider_id, op_id, fingerprint, ref, request_id, driver_id) values (u, p_op, fp, p_ref, rid, r.driver_id);
  insert into public.ride_request_push_intent(request_id, driver_id) values (rid, r.driver_id);
  update public.ride_driver_map_ref set consumed_at = now(), consumed_op = p_op, revoked_at = now() where ref = p_ref;   -- CONSUME, same transaction
  return jsonb_build_object('ok', true, 'request_id', rid, 'replayed', false);
exception when others then
  -- anything unexpected rolls back request + receipt + consumption together. The ordinary request's own refusals (42501, 22023 and OW* codes such as
  -- rate limit or payment method) are re-raised unchanged so the client keeps the same behaviour; the draft is never lost.
  if sqlstate in ('42501','22023') or sqlstate like 'OW%' then raise; end if;
  return jsonb_build_object('ok', false, 'reason', 'create_failed', 'code', sqlstate);
end $f$;

create or replace function public.ride_request_op_receipt(p_op uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object('request_id', request_id, 'outcome', 'created', 'ref', ref) from public.ride_request_ops
                    where rider_id = auth.uid() and op_id = p_op), jsonb_build_object('outcome', 'none')) $$;

revoke all on function public.ride_request_create_preferred(uuid,uuid,jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,text,text,boolean) from public, anon;
grant execute on function public.ride_request_create_preferred(uuid,uuid,jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,text,text,boolean) to authenticated;
revoke all on function public.ride_request_op_receipt(uuid) from public, anon;
grant execute on function public.ride_request_op_receipt(uuid) to authenticated;
drop function if exists public.ride_request_op_abandon(uuid);
drop function if exists public.ride_request_op_refusals_prune(integer);
drop function if exists public.ride_map_refuse(uuid,uuid,text,uuid,text);
drop table if exists public.ride_request_op_refusals;
commit;
