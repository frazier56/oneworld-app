# TOGGLE5 (candidate, hosted migration NOT applied)
Built on candidate/toggle4-wallet-receipts-20261219 @ 93e4e474. Build id 20261219150000-toggle5, wallet chunk Wallet-G5E1eQwF-pc4-tp5.js.

## Server (wallet_role_receipts.sql)
- One owner lock per account (pg_advisory_xact_lock 'wallet_roles:<uid>').
- RPC takes it FIRST, before any payment_methods access; then replay check, then canonical revision + selected set (`p_expected`) validated in the same txn; stale -> stores receipt, returns latest selection, zero role writes.
- Every other writer of the role set takes the same lock via triggers on payment_methods (insert/delete/update of is_primary,is_secondary,user_id):
  - BEFORE STATEMENT trigger: direct authenticated writes (older clients via PostgREST: PayPal/Wise removal, anything own-row) lock before any row is touched.
  - BEFORE ROW trigger: service-role writers (detach function, enrollment, default promotion) lock the row owner. Their row lock precedes this trigger.
- Row locks inside the RPC are `FOR UPDATE NOWAIT`. A legacy writer that already holds a row lock but not yet the owner lock makes the RPC return `{status:'busy'}` with NO receipt and ZERO writes (avoids a lock-order deadlock). Client retries the same op (300 ms, 900 ms), then shows the pending/Retry path. Max's exact order therefore yields busy, then conflict on the same-op retry, instead of "blocks, then conflict".
- Two service-role/legacy writers that take row locks in opposite order can still deadlock; PostgreSQL aborts one with 40P01 (retryable; the client treats it as unknown, not as rejection). Not exercised by a test.
- Rollback keeps receipts/state/bump/snapshot/op_status and restores the TOGGLE4 5-arg RPC. Full removal script refuses while any receipt is younger than 30 days.
- TOGGLE4 clients (5 named args) still resolve to the new RPC (p_expected defaults to null).

## Client (tp5)
- owSave writes, reads back, compares, returns true/false. owRole refuses to dispatch unless the account-scoped intent (uuid op, revision, selected set, uid, timestamp) is durably stored; otherwise returns "storage": localized message + reachable Retry control, zero RPC.
- Invalid/foreign/corrupt records are not trusted; expired (>24 h) same-switch intent is verified via op_status, cleared and not re-sent; if verification fails nothing is sent and no second id is created.
- Cleanup failure after a definite outcome is remembered in memory so a deliberate re-toggle gets a new op id; after reload the completed record replays side-effect-free.
- 40001/40P01/55P03/57014/53xxx/08xxx/57Pxx/58xxx/XXxxx are no longer treated as definite rejections.
- p_expected is retried without itself on PGRST202 (server rolled back to the 5-arg RPC).

## Rollout
Keep the wallet role rollout disabled until the TOGGLE5 migration is applied by Lee after Max's PASS (server first, then client). Applying the client before the server still works (5-arg fallback) but does not close the removal race.
