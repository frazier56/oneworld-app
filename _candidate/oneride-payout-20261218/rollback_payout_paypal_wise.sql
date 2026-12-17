drop function if exists public.admin_oneride_driver_pay_links(uuid);
-- restore the live admin_oneride_payout_sent: re-run it with the method list ('bank_transfer','nequi','daviplata','cash','other') and the reference rule for bank_transfer, nequi, daviplata only (live copy is in the Dec 17 2026 database before this migration).
drop function if exists public.my_local_payout_id_type();
