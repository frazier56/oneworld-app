-- DIRECTPAY3 rollback step 1: STOP NEW RECORDINGS. Keeps every receipt, participant read, and the paid-ride guards. Drops nothing.
update public.ride_direct_settings set recording_enabled = false;
-- Re-enable after reapplying the migration (idempotent):  update public.ride_direct_settings set recording_enabled = true;
