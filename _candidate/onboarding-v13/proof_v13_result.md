# v13 rolled-back proof (Supabase wseblryyqxawvbjmylbo)
One DO block applied the claim function (migration 1 claim half) and release_welcome_email() (migration 2) and ran T1-T7 as the member, ending with RAISE EXCEPTION so nothing persisted. (The complete_my_onboarding half of migration 1 is byte-identical to v10-v12 and was proven in the v11 proof.) The file proof_v13_rolled_back.sql is the full version that executes the two migration files verbatim.
Result line:
PROOF_ROLLED_BACK | T1 backfilled=t | T2 backfilled-release-refused=t | T3 first-claim=t | T4 second-claim-refused=t | T5 fresh-release=t | T6 reclaim-after-release=t | T7 old-release-refused=t
Post-check: welcome_sent_at column count 0, claim_welcome_email / release_welcome_email function count 0.
