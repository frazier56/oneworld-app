-- Rollback DRVHIST2 (run only if nothing depends on it). Restores nothing destructive on live data.
drop function if exists public.ride_platform_proof_review(uuid, text, numeric, integer, date, text, integer);
drop function if exists public.ride_platform_proofs_admin(text);
drop function if exists public.ride_platform_proof_orphans(integer);
drop function if exists public.ride_platform_proof_settle(uuid, integer, text, text, numeric, integer, date, jsonb);
drop function if exists public.ride_platform_proof_claim(uuid, text, text, text, text);
drop policy if exists ride_platform_proofs_owner_insert on storage.objects;
drop policy if exists ride_platform_proofs_owner_read on storage.objects;
drop policy if exists ride_platform_proofs_admin_read on storage.objects;
drop table if exists public.ride_platform_proofs;
alter table public.ride_driver_platforms drop column if exists member_since, drop column if exists verified_at, drop column if exists proof_id;
-- The private bucket is kept (delete objects from the dashboard first if you also want it gone).
-- Lockdown (20261218320001): grant insert, update, delete on public.ride_driver_platforms to authenticated; and restore the
-- pre-lockdown ride_driver_extras_save / ride_driver_card definitions from migration history.
