-- DIRECTPAY4 rollback step 1: STOP NEW RECORDINGS. Keeps every receipt, participant read, and the paid-ride guards. Drops nothing.
update public.ride_direct_settings set recording_enabled = false;
-- Re-enable after reapplying the migration (idempotent):  update public.ride_direct_settings set recording_enabled = true;
-- Optional step 2 (only if the same-transaction refund link ever needs to pause; the sweep and replay paths still work):
--   alter table public.ride_refund_requests disable trigger ride_refund_slot_freed_t;   -- re-enable with: enable trigger
