-- CARFLOW11 server contract for the car-type request. CANDIDATE. NOT APPLIED to any hosted database.
-- Needs Max PASS and Lee approval before apply (schema change). Rollback: CARFLOW11_rollback.sql.
--
-- What it does
--  1. One authoritative lock: every car-type request write takes FOR UPDATE on the owner's ride_vehicles row (the legacy functions already do).
--  2. ride_car_class_request_ops: one durable receipt per (owner, operation id). Written in the same transaction as the write.
--  3. create_v2 / cancel_v2 bind owner, vehicle, expected request id and expected revision under that lock.
--  4. A retry with the same operation id returns the ORIGINAL result first, before the current row is looked at.
--  5. A mismatch returns state 'conflict' with the latest row and NO write. The conflict is stored too, so the same operation id can never apply later.
-- Legacy create/cancel are untouched, so old clients keep working and still serialize on the same lock. A legacy write bumps rev, so a v2 retry that was based on the older rev gets 'conflict'.
begin;

create table if not exists public.ride_car_class_request_ops (
  owner_id uuid not null,
  op_id uuid not null,
  kind text not null check (kind in ('create','cancel')),
  vehicle_id uuid not null,
  state text not null check (state in ('applied','conflict')),
  why text,
  request_id uuid,
  request_rev integer,
  to_class text,
  to_luxury boolean,
  reason_norm text,
  expected_request uuid,
  expected_rev integer,
  created_at timestamptz not null default now(),
  primary key (owner_id, op_id)
);
alter table public.ride_car_class_request_ops enable row level security;
drop policy if exists ride_car_class_request_ops_owner_select on public.ride_car_class_request_ops;
create policy ride_car_class_request_ops_owner_select on public.ride_car_class_request_ops for select to authenticated using (owner_id = auth.uid());
revoke all on table public.ride_car_class_request_ops from public, anon, authenticated;
grant select on table public.ride_car_class_request_ops to authenticated;
grant all on table public.ride_car_class_request_ops to service_role;

create or replace function public.ride_car_class_latest_json(p_owner uuid, p_vehicle uuid) returns jsonb
language sql stable security definer set search_path to '' as $$
  select coalesce((select to_jsonb(x) from (
    select id, rev, vehicle_id, to_class, to_luxury, status, reason, decision_note, created_at, decided_at
    from public.ride_car_class_requests where owner_id = p_owner and vehicle_id = p_vehicle
    order by created_at desc limit 1) x), 'null'::jsonb) $$;
revoke all on function public.ride_car_class_latest_json(uuid, uuid) from public, anon, authenticated;

create or replace function public.ride_car_class_request_create_v2(
  p_op uuid, p_vehicle uuid, p_expected_request uuid, p_expected_rev integer,
  p_to text, p_luxury boolean, p_reason text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  uid uuid := auth.uid();
  v public.ride_vehicles; rec public.ride_car_class_request_ops; cur public.ride_car_class_requests;
  rs text := btrim(regexp_replace(coalesce(p_reason,''), '\s+', ' ', 'g'));
  rid uuid; rv integer; fp text; why text;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_op is null or p_vehicle is null then raise exception 'Missing operation.' using errcode = '22023'; end if;
  -- 1. the single authoritative lock (same row the legacy functions lock)
  select * into v from public.ride_vehicles where owner_id = uid for update;
  -- 2. receipt first: a retry returns its own original result, whatever the current row now says
  select * into rec from public.ride_car_class_request_ops where owner_id = uid and op_id = p_op;
  if found then
    if rec.kind <> 'create' or rec.vehicle_id <> p_vehicle or rec.to_class is distinct from p_to
       or rec.to_luxury is distinct from p_luxury or rec.reason_norm is distinct from rs then
      raise exception 'That operation id was already used for something else.' using errcode = '22023';
    end if;
    return jsonb_build_object('state', rec.state, 'replayed', true, 'why', rec.why, 'request_id', rec.request_id,
                              'rev', rec.request_rev, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
  end if;
  -- 3. input and ownership checks (no receipt: these are the same on every retry)
  if p_to is null or p_to not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  if char_length(rs) < 3 or char_length(rs) > 500 then raise exception 'Tell us why (3 to 500 characters).' using errcode = '22023'; end if;
  if v.id is null then raise exception 'Add your car first.' using errcode = '22023'; end if;
  -- 4. bind vehicle and expected request/revision
  if v.id <> p_vehicle then
    why := 'vehicle_changed';
  else
    select * into cur from public.ride_car_class_requests where vehicle_id = v.id and status = 'pending' order by created_at desc limit 1;
    if p_expected_request is null then
      if cur.id is not null then why := 'request_appeared'; end if;
    elsif cur.id is distinct from p_expected_request or cur.rev is distinct from p_expected_rev then
      why := 'request_changed';
    end if;
  end if;
  if why is not null then
    insert into public.ride_car_class_request_ops (owner_id, op_id, kind, vehicle_id, state, why, to_class, to_luxury, reason_norm, expected_request, expected_rev)
    values (uid, p_op, 'create', p_vehicle, 'conflict', why, p_to, p_luxury, rs, p_expected_request, p_expected_rev);
    return jsonb_build_object('state', 'conflict', 'replayed', false, 'why', why, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
  end if;
  if p_to = coalesce(v.confirmed_class,'regular') and coalesce(p_luxury, v.is_luxury) = v.is_luxury then
    raise exception 'That is already your car type.' using errcode = '22023';
  end if;
  -- 5. the write (same shape as the legacy function), then the receipt, in this transaction
  fp := public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury);
  update public.ride_car_class_requests set to_class = p_to, to_luxury = p_luxury, reason = rs,
         from_class = coalesce(v.confirmed_class,'regular'), from_luxury = v.is_luxury, created_at = now(),
         rev = rev + 1, vehicle_fp = fp
   where vehicle_id = v.id and status = 'pending' returning id, rev into rid, rv;
  if rid is null then
    insert into public.ride_car_class_requests (vehicle_id, owner_id, from_class, from_luxury, to_class, to_luxury, reason, vehicle_fp)
    values (v.id, uid, coalesce(v.confirmed_class,'regular'), v.is_luxury, p_to, p_luxury, rs, fp) returning id, rev into rid, rv;
  end if;
  insert into public.ride_car_class_request_ops (owner_id, op_id, kind, vehicle_id, state, request_id, request_rev, to_class, to_luxury, reason_norm, expected_request, expected_rev)
  values (uid, p_op, 'create', p_vehicle, 'applied', rid, rv, p_to, p_luxury, rs, p_expected_request, p_expected_rev);
  return jsonb_build_object('state', 'applied', 'replayed', false, 'request_id', rid, 'rev', rv, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
end $$;

create or replace function public.ride_car_class_request_cancel_v2(
  p_op uuid, p_vehicle uuid, p_expected_request uuid, p_expected_rev integer) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  uid uuid := auth.uid();
  v public.ride_vehicles; rec public.ride_car_class_request_ops; cur public.ride_car_class_requests; why text;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_op is null or p_vehicle is null then raise exception 'Missing operation.' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where owner_id = uid for update;
  select * into rec from public.ride_car_class_request_ops where owner_id = uid and op_id = p_op;
  if found then
    if rec.kind <> 'cancel' or rec.vehicle_id <> p_vehicle then
      raise exception 'That operation id was already used for something else.' using errcode = '22023';
    end if;
    return jsonb_build_object('state', rec.state, 'replayed', true, 'why', rec.why, 'request_id', rec.request_id,
                              'rev', rec.request_rev, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
  end if;
  if v.id is null then raise exception 'Add your car first.' using errcode = '22023'; end if;
  if v.id <> p_vehicle then
    why := 'vehicle_changed';
  else
    select * into cur from public.ride_car_class_requests where vehicle_id = v.id and status = 'pending' order by created_at desc limit 1;
    if p_expected_request is null then
      if cur.id is not null then why := 'request_appeared'; end if;
    elsif cur.id is distinct from p_expected_request or cur.rev is distinct from p_expected_rev then
      why := 'request_changed';
    end if;
  end if;
  if why is not null then
    insert into public.ride_car_class_request_ops (owner_id, op_id, kind, vehicle_id, state, why, expected_request, expected_rev)
    values (uid, p_op, 'cancel', p_vehicle, 'conflict', why, p_expected_request, p_expected_rev);
    return jsonb_build_object('state', 'conflict', 'replayed', false, 'why', why, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
  end if;
  if cur.id is not null then
    update public.ride_car_class_requests set status = 'cancelled', decided_at = now() where id = cur.id;
  end if;
  insert into public.ride_car_class_request_ops (owner_id, op_id, kind, vehicle_id, state, request_id, request_rev, expected_request, expected_rev)
  values (uid, p_op, 'cancel', p_vehicle, 'applied', cur.id, cur.rev, p_expected_request, p_expected_rev);
  return jsonb_build_object('state', 'applied', 'replayed', false, 'request_id', cur.id, 'rev', cur.rev, 'current', public.ride_car_class_latest_json(uid, p_vehicle));
end $$;

revoke all on function public.ride_car_class_request_create_v2(uuid,uuid,uuid,integer,text,boolean,text) from public, anon;
revoke all on function public.ride_car_class_request_cancel_v2(uuid,uuid,uuid,integer) from public, anon;
grant execute on function public.ride_car_class_request_create_v2(uuid,uuid,uuid,integer,text,boolean,text) to authenticated;
grant execute on function public.ride_car_class_request_cancel_v2(uuid,uuid,uuid,integer) to authenticated;

-- Receipts are only needed while a client may still be retrying. Service role runs this weekly.
create or replace function public.ride_car_class_request_ops_prune(p_days integer default 45) returns integer
language sql security definer set search_path to '' as $$
  with d as (delete from public.ride_car_class_request_ops where created_at < now() - make_interval(days => greatest(p_days, 14)) returning 1) select count(*)::int from d $$;
revoke all on function public.ride_car_class_request_ops_prune(integer) from public, anon, authenticated;
grant execute on function public.ride_car_class_request_ops_prune(integer) to service_role;

commit;
