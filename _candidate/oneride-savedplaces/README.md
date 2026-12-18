# OneRide saved places (Home / Work / Saved) — candidate
Stacks on PRICING2 c7963d8b (includes LOCATION2 e2f9d816). Request-Sph1.js = patched copy of Request-Pricing2.js (5 anchored edits), build 20261218550000-savedplaces2.
Re-apply onto a newer base: python3 _candidate/oneride-savedplaces/apply_savedplaces.py <repo> <repo>/SavedHome-Sph1.js (finds live Request chunk from the host; asserts every anchor occurs exactly once). SavedHome imports SavedPlacesCore-Loc1.js (owSpPlace/owSpDist/owSpSplit) - change that import line if LOCATION2 renames the core chunk.
DB (NOT applied, RLS = hard-block, needs Max PASS + Lee): sql/20261218_oneride_saved_places.sql + _rollback.sql. Client works without it (localStorage; table errors are silent).
Privacy trade-off: local saves are kept until sign-out only if the table synced at least once.
Tests: tests/t_sp.py (ROOT=<repo> python3 t_sp.py).
