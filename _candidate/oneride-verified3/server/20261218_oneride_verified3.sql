-- VERIFIED3 (Lee 18 Dec 2026): ONE badge. Verified = the driver has a CURRENT approved ID check AND at least one verified car.
-- GATE-INDEPENDENT: uses public.identity_standing() (approved, not needs_review, document not expired). It does NOT use identity_ok(),
-- so the answer does not change when gate oneride_receive is switched on or off.
-- VERSIONED + SEPARATE: new functions and a new field (verified_v3, v = 3). The existing ride_public_drivers().verified (car only) is NOT touched
-- and keeps meaning "vehicle verified" (Passport "Car check"). A client that does not get verified_v3 with v = 3 shows no badge (unknown).
-- NOT APPLIED. Apply only after Max PASS. Rollback: 20261218_oneride_verified3_rollback.sql (just drops the two new functions).
-- Touches no RLS policy, no table and no payment code. Both functions are SECURITY DEFINER with search_path '' (fully qualified names).

-- 1) Directory: composite for a list of driver ids. Only drivers who are in the public directory (same filters as ride_public_drivers) get a row.
create or replace function public.ride_driver_verified_v3(p_ids uuid[])
 returns table(driver_id uuid, verified_v3 boolean, v smallint)
 language sql
 stable security definer
 set search_path to ''
as $function$
  with ids as (
    select distinct u as driver_id from unnest((coalesce(p_ids, '{}'::uuid[]))[1:100]) u where u is not null
  ),
  pub as (
    select distinct vv.owner_id
      from public.ride_vehicles vv
      join public.profiles p on p.id = vv.owner_id
     where vv.owner_id in (select i.driver_id from ids i)
       and p.suspended_at is null
       and coalesce(p.admin_locked, false) = false
       and coalesce(p.is_public, true) = true
       and p.is_sample = false
       and coalesce(vv.confirmed_class, '') <> 'bus'
  )
  select pub.owner_id,
         (exists (select 1 from public.ride_vehicles cv where cv.owner_id = pub.owner_id and cv.verified_at is not null)
          and coalesce((select s.verified from public.identity_standing(pub.owner_id) s), false)),
         3::smallint
    from pub;
$function$;

revoke all on function public.ride_driver_verified_v3(uuid[]) from public;
grant execute on function public.ride_driver_verified_v3(uuid[]) to anon, authenticated;
comment on function public.ride_driver_verified_v3(uuid[]) is 'VERIFIED3: composite Verified (current approved ID AND a verified car, gate-independent) for public-directory drivers; max 100 ids.';

-- 2) Ride detail: the composite for the drivers on ONE ride, for the rider and for drivers on that ride only.
create or replace function public.ride_participant_verified_v3(p_request_id uuid)
 returns table(driver_id uuid, verified_v3 boolean, v smallint)
 language sql
 stable security definer
 set search_path to ''
as $function$
  with me as (select auth.uid() as uid),
  ride as (
    select r.id, r.rider_id, r.booked_driver_id from public.ride_requests r where r.id = p_request_id
  ),
  allowed as (
    select 1 from ride, me
     where me.uid is not null
       and (ride.rider_id = me.uid
            or ride.booked_driver_id = me.uid
            or exists (select 1 from public.ride_request_drivers d where d.request_id = p_request_id and d.driver_id = me.uid))
  ),
  drivers as (
    select d.driver_id from public.ride_request_drivers d where d.request_id = p_request_id
    union
    select ride.booked_driver_id from ride where ride.booked_driver_id is not null
  )
  select dr.driver_id,
         (exists (select 1 from public.ride_vehicles cv where cv.owner_id = dr.driver_id and cv.verified_at is not null)
          and coalesce((select s.verified from public.identity_standing(dr.driver_id) s), false)),
         3::smallint
    from drivers dr
   where exists (select 1 from allowed);
$function$;

revoke all on function public.ride_participant_verified_v3(uuid) from public, anon;
grant execute on function public.ride_participant_verified_v3(uuid) to authenticated;
comment on function public.ride_participant_verified_v3(uuid) is 'VERIFIED3: composite Verified per driver on one ride; empty unless the caller is the rider or a driver on that ride.';
