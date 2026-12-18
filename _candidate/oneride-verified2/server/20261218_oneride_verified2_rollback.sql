-- Rollback for VERIFIED2: restore the previous directory flag (car only) and drop the ride flag.
drop function if exists public.ride_participant_verified(uuid);
create or replace function public.ride_public_drivers(p_limit integer default 50)
 returns table(driver_id uuid, full_name text, photo_url text, score numeric, year smallint, make text, model text, colour text, verified boolean, public_service boolean, ride_rating numeric, ride_reviews integer)
 language sql
 stable security definer
 set search_path to ''
as $function$
  select v.owner_id, p.full_name, p.photo_url, p.score_v9_snapshot,
         v.year, v.make, v.model, v.colour, v.verified_at is not null, v.service_type = 'public',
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
  order by (v.verified_at is not null) desc, p.score_v9_snapshot desc nulls last, v.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$function$;
