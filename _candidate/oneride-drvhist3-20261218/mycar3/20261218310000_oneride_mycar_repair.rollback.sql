-- ROLLBACK for 20261218310000-mycar2: restores the 20261218270000 versions of the functions and removes the repair objects.
-- (Notification rows already rewritten to /rides/vehicle/ stay: that is the canonical route.)
drop trigger if exists zz2_ride_vehicles_cancel_stale on public.ride_vehicles;
drop function if exists public.zz2_ride_vehicles_cancel_stale();
drop function if exists public.admin_ride_car_class_decide(uuid, boolean, text, integer, text);
drop function if exists public.admin_ride_car_decide(uuid, boolean, text, uuid, text);
create or replace function public.ride_car_class_request_create(p_to text, p_luxury boolean, p_reason text) returns uuid
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; rid uuid; rs text := btrim(coalesce(p_reason,''));
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_to is null or p_to not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  if char_length(rs) < 3 or char_length(rs) > 500 then raise exception 'Tell us why (3 to 500 characters).' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where owner_id = auth.uid() for update;
  if not found then raise exception 'Add your car first.' using errcode = '22023'; end if;
  if p_to = coalesce(v.confirmed_class,'regular') and coalesce(p_luxury, v.is_luxury) = v.is_luxury then
    raise exception 'That is already your car type.' using errcode = '22023';
  end if;
  update public.ride_car_class_requests set to_class = p_to, to_luxury = p_luxury, reason = rs,
         from_class = coalesce(v.confirmed_class,'regular'), from_luxury = v.is_luxury, created_at = now()
   where vehicle_id = v.id and status = 'pending' returning id into rid;
  if rid is null then
    insert into public.ride_car_class_requests (vehicle_id, owner_id, from_class, from_luxury, to_class, to_luxury, reason)
    values (v.id, auth.uid(), coalesce(v.confirmed_class,'regular'), v.is_luxury, p_to, p_luxury, rs) returning id into rid;
  end if;
  return rid;
end $$;
create or replace function public.ride_car_class_request_cancel() returns void
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  update public.ride_car_class_requests set status = 'cancelled', decided_at = now() where owner_id = auth.uid() and status = 'pending';
end $$;
revoke all on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() from public, anon;
grant execute on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() to authenticated;
create or replace function public.admin_ride_car_class_requests(p_scope text default 'pending') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('id', r.id, 'vehicle_id', r.vehicle_id, 'driver_id', r.owner_id,
      'driver_name', coalesce(p.full_name, 'Driver'), 'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'from_class', r.from_class, 'from_luxury', r.from_luxury, 'to_class', r.to_class, 'to_luxury', r.to_luxury,
      'reason', r.reason, 'status', r.status, 'created_at', r.created_at, 'decided_at', r.decided_at, 'decision_note', r.decision_note) x
    from public.ride_car_class_requests r join public.ride_vehicles v on v.id = r.vehicle_id
    left join public.profiles p on p.id = r.owner_id
    where (p_scope = 'all' or (p_scope = 'pending' and r.status = 'pending') or (p_scope = 'done' and r.status in ('approved','denied')))
    order by r.created_at desc limit 200) s), '[]'::jsonb);
end $$;
create or replace function public.admin_ride_car_class_decide(p_id uuid, p_approve boolean, p_note text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare r public.ride_car_class_requests; actor uuid := auth.uid(); nt text := nullif(left(btrim(coalesce(p_note,'')),500),'');
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into r from public.ride_car_class_requests where id = p_id for update;
  if not found then raise exception 'Request not found.' using errcode = 'P0002'; end if;
  if r.status <> 'pending' then return r.status; end if;
  if p_approve then
    perform public._ride_admin_vehicle_update(r.vehicle_id, r.to_class, r.to_luxury, 'admin', false, false, false);
  end if;
  update public.ride_car_class_requests set status = case when p_approve then 'approved' else 'denied' end,
         decided_at = now(), decided_by = actor, decision_note = nt where id = p_id;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (r.owner_id, 'oneride_car_type', case when p_approve then 'Car type updated' else 'Car type request answered' end,
          case when p_approve then 'Your car type is now ' || replace(r.to_class,'_',' ') || '.' else 'We kept your car type as it is.' || coalesce(' ' || nt,'') end,
          '/oneride/vehicle', jsonb_build_object('request_id', r.id, 'approved', p_approve));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_class_approve' else 'ride_car_class_deny' end, 'ride_car_class_requests:' || r.id::text,
          jsonb_build_object('vehicle_id', r.vehicle_id, 'from', r.from_class, 'to', r.to_class, 'to_luxury', r.to_luxury));
  return case when p_approve then 'approved' else 'denied' end;
end $$;
create or replace function public.admin_ride_cars(p_scope text default 'waiting') returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
    select jsonb_build_object('vehicle_id', v.id, 'driver_id', v.owner_id, 'driver_name', coalesce(p.full_name, 'Driver'),
      'year', v.year, 'make', v.make, 'model', v.model, 'colour', v.colour, 'plate', v.plate,
      'class', v.confirmed_class, 'luxury', v.is_luxury, 'class_source', v.class_source, 'class_review', v.class_review,
      'verified_at', v.verified_at, 'created_at', v.created_at, 'photo_outside_count', v.photo_outside_count,
      'check', (select jsonb_build_object('id', k.id, 'status', k.status, 'reason', k.reason, 'photos', to_jsonb(k.photos), 'created_at', k.created_at)
                from public.ride_vehicle_checks k where k.vehicle_id = v.id order by k.created_at desc limit 1)) x
    from public.ride_vehicles v left join public.profiles p on p.id = v.owner_id
    where (p_scope = 'all' or (p_scope = 'waiting' and (v.verified_at is null or v.class_review))
           or (p_scope = 'approved' and v.verified_at is not null))
    order by v.created_at desc limit 200) s), '[]'::jsonb);
end $$;
create or replace function public.admin_ride_car_decide(p_vehicle uuid, p_approve boolean, p_reason text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare v public.ride_vehicles; actor uuid := auth.uid(); rs text := nullif(btrim(coalesce(p_reason,'')),''); k uuid; c record; lux boolean;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into v from public.ride_vehicles where id = p_vehicle for update;
  if not found then raise exception 'Car not found.' using errcode = 'P0002'; end if;
  select id into k from public.ride_vehicle_checks where vehicle_id = v.id order by created_at desc limit 1;
  if p_approve then
    if v.verified_at is not null then return 'approved'; end if;
    select * into c from public.ride_classify_car(v.make, v.model, v.year::int, null);
    lux := case when v.class_source = 'auto' then c.lux_eligible else v.is_luxury end;
    perform public._ride_admin_vehicle_update(v.id, null, lux, null, null, true, false);
    if k is not null then
      update public.ride_vehicle_checks set status = 'approved', reason = null, reviewed_by = actor, reviewed_at = now() where id = k;
    end if;
  else
    if rs is null or rs not in ('not_a_car','edited','same_photo','make_model','colour','plate_not_visible','plate_mismatch','need_inside_and_outside','too_many_attempts','other') then
      raise exception 'Pick a reason.' using errcode = '22023';
    end if;
    perform public._ride_admin_vehicle_update(v.id, null, null, null, null, false, true);
    if k is not null then
      update public.ride_vehicle_checks set status = 'rejected', reason = rs, reviewed_by = actor, reviewed_at = now() where id = k;
    end if;
  end if;
  insert into public.notifications (user_id, type, title, body, action_url, metadata)
  values (v.owner_id, 'oneride_car_review', case when p_approve then 'Your car is approved' else 'Your car needs new photos' end,
          case when p_approve then 'You can drive with this car.' else 'Open My car to see what to fix.' end,
          '/oneride/vehicle', jsonb_build_object('vehicle_id', v.id, 'approved', p_approve, 'reason', rs));
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (actor, case when p_approve then 'ride_car_approve' else 'ride_car_reject' end, 'ride_vehicles:' || v.id::text,
          jsonb_build_object('class', v.confirmed_class, 'reason', rs));
  return case when p_approve then 'approved' else 'rejected' end;
end $$;
revoke all on function public.admin_ride_car_class_requests(text), public.admin_ride_cars(text),
  public.admin_ride_car_class_decide(uuid,boolean,text), public.admin_ride_car_decide(uuid,boolean,text) from public, anon;
grant execute on function public.admin_ride_car_class_requests(text), public.admin_ride_cars(text),
  public.admin_ride_car_class_decide(uuid,boolean,text), public.admin_ride_car_decide(uuid,boolean,text) to authenticated;
revoke all on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() from public, anon;
grant execute on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() to authenticated;
grant execute on function public.ride_car_photo_split_set(int) to authenticated;
drop function if exists public.ride_vehicle_check_settle(uuid,text,text[],smallint,integer,text,text,text,text,text,text,jsonb,text);
drop function if exists public.ride_vehicle_check_settle(uuid,text,text[],smallint,integer,text,text,text,text,text,text,jsonb);
drop function if exists public.ride_vehicle_check_state(uuid);
drop index if exists public.ride_vehicle_checks_submission_uq;
alter table public.ride_vehicle_checks drop column if exists submission_key, drop column if exists photo_outside_count;
alter table public.ride_car_class_requests drop column if exists rev, drop column if exists vehicle_fp;
drop function if exists public.ride_vehicle_fp(text,text,int,text,boolean);
