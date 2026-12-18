# MYCAR-PICK candidate (17 Dec 2026)
Type-ahead Make / Model pickers on the driver My car page. Built on COMBO2-INT2 (b99f12cc).
- apply_pick.py <repo>  — re-runnable; patches the CURRENT My car chunk (must contain OwType), new chunk + host + app-version.json. Prints ALREADY APPLIED if run twice.
- sql/20261218450000_oneride_car_pick_rpcs.sql (+ rollback) — NOT APPLIED. Two security-definer search RPCs. Must be applied before release (standing yes). Client degrades safely if missing.
- sql/20261218450001_oneride_catalog_seed_extension.sql — NOT APPLIED. 84 new catalog rows, 16 new makes. Optional but recommended (BMW 330e/330d, Toyota Hilux, Ford Mustang were missing).
- tests/t_pick.py — Chrome tests (31 checks per run; matrix en/es x light/dark x 390/320 + missing-RPC degrade).
Proof of RPCs: executed in one rolled-back transaction (exception raised at the end); afterwards catalog still 1,944 rows and 0 new functions.
