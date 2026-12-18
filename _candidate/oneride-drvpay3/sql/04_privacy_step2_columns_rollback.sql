-- Rollback of step 4: returns the previous column grants. last_payload is still NULL on every row (step 3 masks it and stays), so no raw reply becomes visible.
revoke select on public.local_payouts from authenticated;
grant select on public.local_payouts to authenticated;
