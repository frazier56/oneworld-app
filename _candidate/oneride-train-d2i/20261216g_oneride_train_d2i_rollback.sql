-- Rollback D2i -> D2h: the D2i migration only added one read-only function.
drop function if exists public.ride_share_state(uuid);
