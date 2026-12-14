# Profession v15 (candidate): server-owned version counter

Max held v14 (89cb3a08): its save token used device wall clocks, so two devices with offset clocks broke it both ways.
v15 uses NO client clock or client ordering. profiles.profession_row_version is a bigint the database alone increments (+1 per accepted guarded write; null = 0).
The client reads the version once per save (after earlier saves of the page settled), sends it as profession_expected_version on the first write and every later write of the same save
(each accepted write returns the new version, so one save never rejects itself). A stale expected version is ignored as a whole by the trigger; the client sees its own nonce did not come back =
"a newer save exists" (existing EN and Colombian ES message), no Saved, no success callbacks, no further writes.
Writes with no expected version (older clients, edge functions) behave as before. If the migration is not applied the client falls back to unguarded saves (v12 behaviour).
Date.now remains only as local wait timeouts (Done waits up to 12 s), never as ordering.

Migration (FILE ONLY, NOT APPLIED, flagged for Lee): migration_profession_categories_v12_row_version_guard.sql. Replaces v14's migration_profession_categories_v12_save_order_guard.sql (removed from this branch).
Adds 3 columns on profiles and a column-level grant (select on all three, update on expected_version and nonce; the counter itself has no client UPDATE grant). Apply after v10 and v11.

Results: see harness/v15/res. v15.test t15a (v10+v11+v12) 355/355, t15b (v10+v12) 355/355; ordering model 180 orderings 0 violations on both chains (99 violations without the guard);
Max's clock-offset repros on v14: 100/160 (fails), on v15 pass; real Chrome 390px EN/ES light/dark 72/72 plus clock repros 40/40; mutants killed 14/14.
Not run: Max's full QA suites and adjacent suites (Founder, One Match, OneRide, sign-in).
