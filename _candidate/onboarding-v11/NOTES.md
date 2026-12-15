# Onboarding v11 (candidate, parent e03a5062, built on v10 245bf25f)
Fixes Max's v10 hold.
1. Finish sends the city typed or selected on Location. Server or saved city is used only when the field was never touched. No other-tab marker overrides it.
2. Server decides duplicates. Migration (unchanged v10 file) makes a repeat complete a no-op. Client calls claim_welcome_email() and skips welcome on false; if the RPC is missing or errors it falls back to the per-browser marker (no double send in one context). welcome-email/index.ts is candidate source only, NOT deployed; production has no welcome-email function and send-transactional-email has no welcome template.
3. Advertise city comes only from a successful profile read or explicit entry. Pending, failed or null read shows the read state or a required-city prompt (EN and es-CO); handoff blocked until confirmed. Explicit re-entry during a delayed read saves that city (one PATCH) before the composer.
Honest limits: with the OLD SQL, a stalled-heartbeat tab and a takeover tab in the same browser can let the later city win; closed only once the migration is applied. Legacy v10 test P_stalled conflicts with the explicit-city rule by design.
Migration NOT applied. Needs Lee's plain yes.

Test results (v11 entry, Playwright, real time, EN and es-CO)
- t_v11 hostile suite: 72/72 pass. On v10 it fails: F1 stored-Medellin, F1c abandoned owner, A pending/nullloc/re-entry, T2 two contexts with migration (welcome sent twice).
- Rolled-back SQL proof (proof_two_context_result.md): city kept from first commit true, stamp unchanged true, claims A=true B=false retry=false. Post-check: column and function absent.
- Legacy onbC t0-t16: identical to v10 baseline (no new failures).
- t_v8 38 to 36 plus H_handoff 12/12 with a profile-read mock (old fixture had no profile read, so handoff is now correctly blocked).
- t_v9: only L4 fails, identically on v10 in isolation (superseded by t_v10 L4).
- t_v10: 138/144. Intentional differences: P_stalled (conflicts with explicit-city rule) and N2 typed (explicit entry now enables handoff by spec).
- Max's own suites (OneRide, Update Prompt, Founder/One Match, native Web Locks matrix, stale-city) not run by me: repeat on exact hash.
