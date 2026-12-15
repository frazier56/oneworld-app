# v11 two-context proof (Supabase wseblryyqxawvbjmylbo, rolled back)
Run via one DO block that applies the unchanged v10 migration, resets one member to incomplete inside the transaction, then simulates context A and context B (both read incomplete) landing in sequence. Ends with RAISE EXCEPTION, so nothing persisted.

Result line:
PROOF_ROLLED_BACK | T7 two contexts: city kept from first commit (Medellin)=true stamp unchanged=true | T8 welcome claims: A=true B=false retry=false

Post-check: see NOTES.md (welcome_sent_at column and claim_welcome_email absent after the run).
