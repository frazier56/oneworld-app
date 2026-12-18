-- Rollback of privacy step 3, deliberately PARTIAL (Max HOLD 05fc3916 block 4): masking and the private archive are kept.
-- It never copies raw payloads back into the owner-readable public.local_payouts.last_payload column. It removes only the retention helper.
-- A full reversal of masking is a legal/privacy decision (Ley 1581) and is intentionally not provided as a script.
drop function if exists local_payout_private.purge_expired_payloads();
