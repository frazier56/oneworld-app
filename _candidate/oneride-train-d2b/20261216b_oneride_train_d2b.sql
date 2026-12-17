-- OneRide Train D2b: server helpers. Additive. NOT APPLIED. Needs Lee's go before it runs.
-- The app works without it: the class filter on View Drivers stays hidden, and "Stop sharing"
-- stops on the phone only (the driver row is replaced by the next share or ages out).

-- 1. Read a visible driver's confirmed class (View Drivers filter and the request price).
--    ride_vehicles is owner-only by RLS, so riders cannot read it directly.
create or replace function public.ride_driver_classes(p_ids uuid[])
returns table(driver_id uuid, confirmed_class text, suggested_class text, is_luxury boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_ids is null or cardinality(p_ids) > 100 then raise exception 'too many drivers' using errcode = '22023'; end if;
  return query
    select v.owner_id, v.confirmed_class, v.suggested_class, coalesce(v.is_luxury, false)
      from public.ride_vehicles v
      join public.profiles p on p.id = v.owner_id
     where v.owner_id = any (p_ids)
       and p.suspended_at is null
       and coalesce(p.admin_locked, false) = false
       and coalesce(p.is_public, true) = true
       and p.is_sample = false;
end $$;
revoke all on function public.ride_driver_classes(uuid[]) from public, anon;
grant execute on function public.ride_driver_classes(uuid[]) to authenticated;

-- 2. The driver stops sharing: delete their own live row for that ride.
create or replace function public.ride_share_stop(p_request uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = auth.uid();
end $$;
revoke all on function public.ride_share_stop(uuid) from public, anon;
grant execute on function public.ride_share_stop(uuid) to authenticated;

-- 3. Luxury approval belongs to One World for one car. If a driver changes the car
--    (make, model, year or plate), Luxury drops back to false until One World reviews it again.
create or replace function public.ride_vehicle_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.suggested_class := null; new.is_luxury := false;
    else
      new.suggested_class := old.suggested_class;
      if (new.make, new.model, new.year, new.plate) is distinct from (old.make, old.model, old.year, old.plate)
        then new.is_luxury := false;
        else new.is_luxury := old.is_luxury;
      end if;
    end if;
  end if;
  return new;
end $$;
