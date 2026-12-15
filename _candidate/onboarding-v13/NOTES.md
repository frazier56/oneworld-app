# Onboarding v13 (parent: v12 3c227b74, on main e03a5062)
## CLIENT release scope = the entry file only (index-DpAwH6VP.js)
Change (2 inserted/replaced fragments): the Advertise city field is a controlled input whose displayed value is blank until the profile read returns or the member edits. A single trusted insertText/paste of the whole old-draft city (Bogota) set the same state value, so React did not re-render and restored the blank value, and Create looked disabled. v13 adds a render counter state (obzAdEdN) bumped on every input event, so the typed value is shown at once. Explicit-edit flag, one PATCH, stale-city rules are unchanged from v12.
Tests (real time, EN+ES, t_v13.py P3): v12 32/4 (insertText and fill fail, display only), v13 36/36. t_v12 W1 32/32, A2 20/20, T2b 16/16, REG 40/0 on v13, same as v12. Legacy t0-t16: see logs/legacy_summary.txt.
Production today has no welcome-email function; the client's welcome call fails closed (404 caught, no crash, no double send), proven by W1 handler:missing cases.
## SERVER TRACK (separate later rollout, NOT part of the client release, NOT applied, NOT deployed)
1. migration_onboarding_v10_idempotent_complete.sql (byte-identical to v12, sha256 7b1fa761...)
2. NEW migration_onboarding_v13_release_welcome_claim.sql (sha256 ea93c9dd...), rollback file included. Adds release_welcome_email(): gives back a FRESH (<10 min) claim, never a back-filled row.
3. welcome-email/index.ts: after a provider failure it calls release_welcome_email() then returns 502, so a retry can deliver. Test tests/handler_release_test.mjs (node --experimental-strip-types): v13 9/9, v12 5/4 fail (claim stranded). 
4. Still undeployed: the welcome function, the "welcome" template in send-transactional-email.
