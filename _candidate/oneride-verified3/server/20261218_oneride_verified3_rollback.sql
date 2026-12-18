-- Rollback for VERIFIED3: drop the two new functions. Nothing else was changed, so nothing else needs restoring.
-- Safe in either order: a client that cannot read verified_v3 (v = 3) shows no badge; the old car-only flag and Car check are unaffected.
drop function if exists public.ride_driver_verified_v3(uuid[]);
drop function if exists public.ride_participant_verified_v3(uuid);
