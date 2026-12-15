# Onboarding v10 (candidate), parent origin/main e03a5062
Client entry: index-DpAwH6VP.js (sha256 84df14dc2eea35a1f5f1599f05c0d3c7bb5f3224ee928def34f6b5d736c075ad)
Client: strict boolean status only; busy poll advances only on explicit true; Advertise needs a successful fresh server read (retry state EN/ES, never stale draft city); stale-lease takeover waits 6 s extra and re-reads status; city and welcome markers make a repeat completion harmless in the same browser.
Server (PARKED, NOT APPLIED, needs Lee's yes): migration_onboarding_v10_idempotent_complete.sql sha256 7b1fa7617f8861160a05ecf29a72007c917902fc12effd950186d8be0e215dbf. Repeat completion is a no-op (returns existing row, same signature). Adds profiles.welcome_sent_at and claim_welcome_email().
Rollback: rollback_onboarding_v10_idempotent_complete.sql. Proof: proof_rolled_back_result.md.
Needed after apply: the welcome-email edge function must call claim_welcome_email() first and skip if false (not in this candidate).
