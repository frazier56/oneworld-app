# Profession v12: latest save attempt wins
Every save gets an attempt id (owPCBeg). Only the live (latest) attempt may touch UI state, advance or dismiss guided About, or fire callbacks. A superseded attempt is discarded whole, including its category write and its pending marker. Save stays pending until the latest attempt's committed-row re-read ends (12s read timeout shows "not confirmed"). A new save clears the earlier Saved tick at once. Re-opening the editor waits out an in-flight save.
Build base: production main b5c74dba (OneRide v16). No new migration; v11 migration file unchanged, nothing applied.
Run: setup Postgres (setup_db), then env SNIP ENTRY DB MDB PGPORT and run t/*.test.mjs, t/sweep.mjs, t/model_o.mjs, mut12.py, h/shot_v12.py. Results in res/.
Mutants: 40 caught, 1 equivalent (owPCWr gating is redundant: it runs synchronously right after the liveness check).
