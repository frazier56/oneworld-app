# Onboarding v12 (parent: v11 5c85e0df, on main e03a5062)
Changes (entry only):
1. Welcome: browser never claims. It only invokes the welcome-email handler once per context. The handler is the sole owner of claim_welcome_email and the send. Missing handler (404) is caught: no crash, no double send.
2. Advertise: any input event on the city field is an explicit edit. A sentinel baseline makes one PATCH save it even when the typed value equals the stale tab draft while the profile read is pending (same value, and Envigado then Bogota).
3. Not closable client-side: two independent browser contexts before the migration. Needs the parked migration (sha256 7b1fa7617f8861160a05ecf29a72007c917902fc12effd950186d8be0e215dbf) applied. Not applied.
Tests (real time, EN+ES): W1 v11 FAIL / v12 32/32; A2 v11 16/4 / v12 20/20; T2b v11 14/2 / v12 16/16; REG v12 40/0; t_v11 on v12 70/2 (two_ctx old browser-claim model, replaced by T2b); legacy t0-t16 identical to v11 baseline.
Still undeployed: welcome-email function, "welcome" template in send-transactional-email, migration.
