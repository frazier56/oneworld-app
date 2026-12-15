# Rolled-back SQL proof, 15 Dec 2026 (Supabase MCP, DO block that ends in RAISE, nothing persisted)
Afterwards: welcome_sent_at column count 0, claim_welcome_email count 0 (verified).
T0 OLD function, repeat call on a completed member, city changed: true  (the bug)
T1 NEW function, repeat call on a completed member: city unchanged=true, stamp unchanged=true
T2 first completion sets city: true
T3 second completion (different city) is a no-op: city kept, stamp unchanged
T4 claim_welcome_email: first=true, second=false
T5 completed members without welcome marker after backfill: 0
T6 required version bumped to 2 re-completes the member: city set, version=2
Note: the no-op returns the existing row (same signature and return type), not an already_complete flag. Done on purpose to avoid drop/recreate and lost grants.
