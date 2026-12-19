-- Rollback for CARFLOW11. Legacy functions were never changed, so nothing else needs restoring.
-- Receipts are lost; clients fall back to the row-and-reason guard when the table is missing.
begin;
drop function if exists public.ride_car_class_request_ops_prune(integer);
drop function if exists public.ride_car_class_request_cancel_v2(uuid,uuid,uuid,integer);
drop function if exists public.ride_car_class_request_create_v2(uuid,uuid,uuid,integer,text,boolean,text);
drop function if exists public.ride_car_class_latest_json(uuid,uuid);
drop table if exists public.ride_car_class_request_ops;
commit;
