-- VERIFIED2 (Lee 18 Dec 2026): ONE badge. Verified = the driver passed the ID check AND the car is verified.
-- While gate oneride_receive is OFF, identity_ok() returns true, so behaviour is unchanged until Lee switches the gate on.
-- NOT APPLIED. Apply only after Max PASS. Rollback: 20261218_oneride_verified2_rollback.sql
-- Touches no RLS policy and no payment code. Both functions are SECURITY DEFINER with search_path '' (fully qualified names).

-- 1) Directory: verified = car verified AND ID ok. Same columns and order as before.
create or replace function public.ride_public_drivers(p_limit integer default 50)
 returns table(driver_id uuid, full_name text, photo_url text, score numeric, year smallint, make text, model text, colour text, verified boolean, public_service boolean, ride_rating numeric, ride_reviews integer)
 language sql
 stable security definer
 set search_path to ''
as $function$
  select v.owner_id, p.full_name, p.photo_url, p.score_v9_snapshot,
         v.year, v.make, v.model, v.colour,
         (v.verified_at is not null and public.identity_ok(v.owner_id, 'oneride_receive')),
         v.service_type = 'public',
         ar.rating_avg, coalesce(ar.rating_count, 0)
  from public.ride_vehicles v
  join public.profiles p on p.id = v.owner_id
  left join (select reviewee_id, round(avg(rating)::numeric, 2) rating_avg, count(*)::int rating_count
               from public.member_reviews
              where app = 'oneride' and about_role = 'driver' and revealed_at is not null
              group by reviewee_id) ar on ar.reviewee_id = v.owner_id
  where p.suspended_at is null
    and coalesce(p.admin_locked, false) = false
    and coalesce(p.is_public, true) = true
    and p.is_sample = false
    and coalesce(v.confirmed_class, '') <> 'bus'
  order by (v.verified_at is not null and public.identity_ok(v.owner_id, 'oneride_receive')) desc,
           p.score_v9_snapshot desc nulls last, v.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$function$;

-- 2) Ride detail: the narrow flag for the drivers on ONE ride, for the rider and for drivers on that ride only.
create or replace function public.ride_participant_verified(p_request_id uuid)
 returns table(driver_id uuid, verified boolean)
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
         (exists (select 1 from public.ride_vehicles v where v.owner_id = dr.driver_id and v.verified_at is not null)
          and public.identity_ok(dr.driver_id, 'oneride_receive')) as verified
  from drivers dr
  where exists (select 1 from allowed);
$function$;

revoke all on function public.ride_participant_verified(uuid) from public, anon;
grant execute on function public.ride_participant_verified(uuid) to authenticated;
comment on function public.ride_participant_verified(uuid) is 'VERIFIED2: car verified AND ID ok, per driver on one ride; empty unless the caller is the rider or a driver on that ride.';
