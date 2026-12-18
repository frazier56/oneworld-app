# PRICEONLY 20261218610000-priceonly  (split out of PRICING4 so fares ship while location UX continues)
Base: origin/main ec7d44ec. Files: Request-PriceOnly.js (new), index-WguBc3sX.js (u2 + 2 Request refs), app-version.json (same id).
Run: node _candidate/priceonly/test_priceonly.mjs  (21/21, grid 5280, declines 0, uplifts 4122)
     node _candidate/priceonly/test_regression.mjs (released chunk is a subsequence; no location/pin/retry tokens)
Not run: real-browser rider-adjacent/alias/warm/cold replay (minified chunk not renderable in harness) - Max's scoped replay needed.
## Ten classes
1 Money: floor at released class/Luxury fare, zero declines on 5280 grid.
2 Currency: USD path untouched (w:OWCF0 for USD).
3 Bad input: non-finite/out-of-range route gives no quote (owSane).
4 Airport: coordinates within 2 km of MDE only, never names; any leg/stop.
5 Time zone: demand window evaluated in America/Bogota.
6 Scope: no location/pin/saved-places/retry/neutral-label change (regression test).
7 Stale refs: host u2 + app-version.json one id; 2 Request refs swapped; PICK6 Vehicle refs untouched.
8 Cache: new chunk filename Request-PriceOnly.js.
9 Rollback: revert = main ec7d44ec host + manifest.
10 Syntax: node --check passes.
