begin;
drop function if exists public.ride_trip_review_submit(uuid, int, int, int, int);
drop function if exists public._ride_clean_strike_check(uuid);
drop table if exists public.ride_trip_reviews;
commit;
