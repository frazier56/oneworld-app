-- Rollback of privacy step 1: put the payloads back on the rows, remove the trigger and the internal table.
drop trigger if exists local_payouts_payload_private_t on public.local_payouts;
update public.local_payouts l set last_payload = p.payload from local_payout_private.payloads p where p.payout_id = l.id and l.last_payload is null;
drop function if exists local_payout_private.payload_to_private();
drop table if exists local_payout_private.payloads;
