-- rollback for 20261218270000-mycar (run only if no bus class rows exist; it re-narrows the checks)
drop policy if exists ride_vehicle_photos_admin_read on storage.objects;
drop function if exists public.admin_ride_vehicle_set_class(uuid,text,boolean,boolean);
drop function if exists public.admin_ride_car_decide(uuid,boolean,text);
drop function if exists public.admin_ride_cars(text);
drop function if exists public.admin_ride_car_class_decide(uuid,boolean,text);
drop function if exists public.admin_ride_car_class_requests(text);
drop function if exists public._ride_admin_vehicle_update(uuid,text,boolean,text,boolean,boolean,boolean);
drop function if exists public.ride_car_class_request_cancel();
drop function if exists public.ride_car_class_request_create(text,boolean,text);
drop table if exists public.ride_car_class_requests;
drop function if exists public.ride_car_photo_split_set(int);
drop trigger if exists zz_ride_vehicles_classify on public.ride_vehicles;
drop function if exists public.zz_ride_vehicles_classify();
alter table public.ride_vehicles drop column if exists photo_outside_count, drop column if exists class_review, drop column if exists class_source;
drop function if exists public.ride_classify_car(text,text,int,text);
drop table if exists public.ride_vehicle_catalog;
drop function if exists public.ride_norm_make(text);
drop function if exists public.ride_norm(text);
update public.ride_vehicles set confirmed_class = 'van' where confirmed_class = 'bus';
update public.ride_vehicles set suggested_class = 'van' where suggested_class = 'bus';
delete from public.vehicle_class_cache where vehicle_class = 'bus';
alter table public.ride_vehicles drop constraint ride_vehicles_confirmed_class_chk;
alter table public.ride_vehicles add constraint ride_vehicles_confirmed_class_chk check (confirmed_class is null or confirmed_class = any (array['regular','comfort','small_suv','large_suv','van']));
alter table public.ride_vehicles drop constraint ride_vehicles_suggested_class_chk;
alter table public.ride_vehicles add constraint ride_vehicles_suggested_class_chk check (suggested_class is null or suggested_class = any (array['regular','comfort','small_suv','large_suv','van']));
alter table public.vehicle_class_cache drop constraint vehicle_class_cache_vehicle_class_check;
alter table public.vehicle_class_cache add constraint vehicle_class_cache_vehicle_class_check check (vehicle_class = any (array['regular','comfort','small_suv','large_suv','van']));
-- restore ride_public_drivers without the bus filter
create or replace function public.ride_public_drivers(p_limit integer default 50)
returns table(driver_id uuid, full_name text, photo_url text, score numeric, year smallint, make text, model text, colour text, verified boolean, public_service boolean, ride_rating numeric, ride_reviews integer)
language sql stable security definer set search_path to '' as $function$
  select v.owner_id, p.full_name, p.photo_url, p.score_v9_snapshot, v.year, v.make, v.model, v.colour, v.verified_at is not null, v.service_type = 'public', ar.rating_avg, coalesce(ar.rating_count, 0)
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  left join (select reviewee_id, round(avg(rating)::numeric, 2) rating_avg, count(*)::int rating_count from public.member_reviews where app = 'oneride' and about_role = 'driver' and revealed_at is not null group by reviewee_id) ar on ar.reviewee_id = v.owner_id
  where p.suspended_at is null and coalesce(p.admin_locked, false) = false and coalesce(p.is_public, true) = true and p.is_sample = false
  order by (v.verified_at is not null) desc, p.score_v9_snapshot desc nulls last, v.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$function$;
