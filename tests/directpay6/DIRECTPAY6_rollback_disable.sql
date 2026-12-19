-- DIRECTPAY6 rollback: DISABLE FIRST, drop nothing a caller still uses. Not applied hosted.
-- 1) Pause the worker. A scheduled job or Edge enqueue call keeps working (recovery returns {paused:true}); nothing is lost, callbacks still record to the ledger.
update public.ride_late_recovery_settings set enabled = false;
-- 2) Only after the scheduled job is unscheduled AND the Edge function no longer calls enqueue, entry points may be removed (separate approved step):
--    select cron.unschedule('oneride_late_recovery');
--    drop function if exists public.oneride_late_recovery(int,int);
--    drop function if exists public.oneride_late_intake_enqueue(uuid,bigint,text);
-- Data (ledger, retry table, settings) is kept. Re-applying DIRECTPAY5_migration.sql stays valid (old function names are kept as wrappers).
