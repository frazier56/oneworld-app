begin;
drop function if exists public.ride_vehicle_check_review(uuid, text, text, text);
drop function if exists public._ride_review_notify(uuid, text, text, text);
drop table if exists public.ride_review_reasons;
commit;
