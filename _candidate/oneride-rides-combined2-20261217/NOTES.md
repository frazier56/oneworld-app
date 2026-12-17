# combined2 (20261217235500-ridescombined2)
Base: combined 6eff72f3. Fixes: per-field verified places (OWDG keyed pu/s<i>/dr), PriceStepper preview+price use same verified coordinates and withhold until verified, saved-places Unicode normalization (Cyrillic/Han/accented), RideDetail driver privacy (no rider price, fee, percent, 0.8; "You receive" only from server driver_amount).
Needs commission2 DB step: driver sees no number on open offers until server driver_amount exists.
Tests: node _candidate/oneride-rides-combined2-20261217/combined2.test.cjs (37/37); check-build-id.sh OK.
Not re-run: combined.test.cjs (asserts old label-keyed text), core.test.mjs, search5.test.cjs.
