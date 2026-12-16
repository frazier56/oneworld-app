-- Rollback for D2g: back to D2f signatures/bodies. Re-run 20261216d_oneride_train_d2f.sql afterwards (idempotent; it recreates the D2f functions).
drop function if exists public.ride_share_start(uuid, boolean, bigint, bigint);
drop function if exists public.ride_share_location(uuid, double precision, double precision, real, uuid, integer);
drop function if exists public.ride_driver_location_get(uuid);
drop function if exists public.ride_share_stop(uuid, bigint);
-- then run 20261216d_oneride_train_d2f.sql. The version / started_at / acquired_at columns are harmless and left in place.
