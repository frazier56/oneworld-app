-- DRVPAY3 privacy STEP 4 (OPTIONAL, NOT APPLIED; apply only after Max confirms no client selects local_payouts.*): the driver can read only
-- status, amount, dates and the masked destination label. Hides processor ids, references, failure text, manual references and last_payload.
revoke select on public.local_payouts from authenticated;
grant select (id, source, source_ref, recipient_id, amount_minor, currency, not_before, status, waiting_reason, destination,
              created_at, updated_at, submitted_at, paid_at, failed_at, batch_id)
  on public.local_payouts to authenticated;
-- RLS policy local_payouts_own_read (recipient_id = auth.uid()) is unchanged.
