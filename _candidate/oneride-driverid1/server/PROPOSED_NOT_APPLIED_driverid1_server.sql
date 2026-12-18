-- DRIVERID1: PROPOSED server changes. NOT APPLIED. Needs Lee approval and Max PASS (auth/payment-adjacent).
-- Client works without any of this; these make two things better once the gate is on.

-- (A) Rider badge follows ID status: "Verified" = car verified AND identity_ok(owner,'oneride_receive').
-- identity_ok returns TRUE while the gate is OFF, so behaviour is unchanged until Lee switches the gate on.
-- Original (live) body kept in the rollback block below.
create or replace function public.ride_public_drivers(p_limit integer default 50)
 returns table(driver_id uuid, full_name text, photo_url text, score numeric, year smallint, make text, model text, colour text, verified boolean, public_service boolean, ride_rating numeric, ride_reviews integer)
 language sql stable security definer set search_path to ''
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
  order by (v.verified_at is not null and public.identity_ok(v.owner_id, 'oneride_receive')) desc, p.score_v9_snapshot desc nulls last, v.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$function$;

-- (B) Optional: let the driver see WHY a check was declined and the document country (own row only).
-- New function, so my_identity_status() is not touched. Client does not call it yet.
create or replace function public.my_identity_detail()
 returns table(last_status text, reason_code text, doc_country text)
 language sql stable security definer set search_path to 'public','pg_temp'
as $$
  select v.status, v.reason_code, v.doc_country
    from public.identity_verifications v
   where v.user_id = auth.uid()
   order by v.created_at desc limit 1;
$$;
revoke all on function public.my_identity_detail() from public, anon;
grant execute on function public.my_identity_detail() to authenticated;

/* ROLLBACK
create or replace function public.ride_public_drivers(p_limit integer default 50) ... original: verified column = (v.verified_at is not null), order by (v.verified_at is not null) desc, ... (see live definition captured 2026-12-18)
drop function if exists public.my_identity_detail();
*/
