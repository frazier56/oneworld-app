-- Rollback D2h -> D2g: drop the D2h signatures and table, then RE-RUN 20261216e_oneride_train_d2g.sql (idempotent; recreates the D2g functions and trigger function).
drop function if exists public.ride_share_start(uuid, boolean, uuid, bigint, bigint);
drop function if exists public.ride_share_stop(uuid, uuid, bigint);
drop function if exists public.ride_share_verdict(public.ride_location_sharing, timestamptz, jsonb);
drop table if exists public.ride_share_cmd;
alter table public.ride_location_sharing drop column if exists last_client;
