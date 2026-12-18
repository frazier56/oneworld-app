-- Rollback for 20261218450000_oneride_car_pick_rpcs.sql (drops only the two new functions).
drop function if exists public.ride_car_make_search(text, integer);
drop function if exists public.ride_car_model_search(text, text, integer, integer);
