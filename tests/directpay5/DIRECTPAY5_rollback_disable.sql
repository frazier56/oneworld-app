-- DIRECTPAY4 rollback step 1: STOP NEW RECORDINGS. Keeps every receipt, participant read, and the paid-ride guards. Drops nothing.
update public.ride_direct_settings set recording_enabled = false;
-- Re-enable after reapplying the migration (idempotent):  update public.ride_direct_settings set recording_enabled = true;
-- Optional step 2 (only if the same-transaction refund link ever needs to pause; the sweep and replay paths still work):
--   alter table public.ride_refund_requests disable trigger ride_refund_slot_freed_t;   -- re-enable with: enable trigger

-- DIRECTPAY5 additions (disable only; never drop ledgers while receipts exist):
drop function if exists public.oneride_late_recovery(integer,integer);
drop function if exists public.oneride_late_intake_enqueue(uuid,bigint,text);
-- keep table public.ride_late_intake_retry (holds unprocessed provider approvals)
-- To restore DIRECTPAY4 behaviour re-apply DIRECTPAY4_migration.sql (CREATE OR REPLACE of drain and oneride_wompi_paid).
