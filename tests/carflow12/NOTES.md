# CarFlow12 (supersedes CarFlow11 8703b7a2)

Max's CARFLOW11 INTEGRATION HOLD: the candidate was based on 4bae1ec0 and restored "My car / Mi carro" in the host `myCar` dictionary, losing the MYCAR3b labels on main b505b551.

## What was done
- New branch `candidate/carflow12-20261219` from live main b505b551.
- `Vehicle-Car11.js` = 3-way merge (`git merge-file`) of main's `Vehicle-Car10.js` (MYCAR3/3b) with the CarFlow11 delta (4bae1ec0:Vehicle-Car10.js -> 8703b7a2:Vehicle-Car11.js). 0 conflicts. All MYCAR3b strings are kept; CarFlow11 strings (Keep my text, Use saved version, Check again) present.
- Host `index-WguBc3sX.js` = main's file with exactly two edits: the two `Vehicle-Car10.js` references -> `Vehicle-Car11.js`, and the build id. Nothing else changed, so every MYCAR3b host label (Driver profile setup, sidebar, history) is byte-identical to main.
- `Vehicle-Car10.js`, `History-va3PLWLO.js`, `Home-Car7.js`, `OwCarKit-Car7.js` are byte-identical to main (old URLs preserved for mixed-cache loads).
- `app-version.json` and the host updater constant carry one build id.
- Server SQL `tests/carflow11/server/CARFLOW11_migration.sql` / rollback / fixture are byte-identical to 8703b7a2 and stay UNAPPLIED. Legacy functions untouched.

## Verification
See `tests/carflow12/RESULTS.md`.
