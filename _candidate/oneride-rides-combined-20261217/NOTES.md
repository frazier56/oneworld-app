# OneRide combined candidate (polish6 + bilingual search v5 + recent/frequent places)
Build id `20261217230500-ridescombined`. Base: production main bd996bdc. Not released. No schema, RLS, payment, auth change.
Request chunk = token-level 3-way merge (0 conflicts) of polish6, search v5, saved places; `merge_request.sh` + `build_combined.py` reproduce it.
Rides tile on the passport stays the polish6 dash until the driver-card database function is applied (separate patch).

## New in this build (saved-places attacker blocks)
1. Saved drop-off now carries a verified place (same guard shape search v5 reads): country from the saved row, else reverse geocode of its saved coordinates. No coordinates or country -> field is filled but NOT verified, note says to choose it from the search list; submit refuses it (search v5 rule).
2. Pickup autofill obeys the pickup field's rule (Colombia device -> Colombia only). Otherwise pickup stays empty with "type your pickup address" (EN + Colombian ES).
Minors: hide list cleared on SIGNED_OUT; recent/frequent merge of label variants (case, accents, ", Colombia", prefix extension, 60 m); a saved guard never satisfies a transcontinental pickup.

## Ten classes, one line each
1 id match: index u2 == manifest, test fails on mismatch. 2 stale read: late geocode/country result ignored if the drop-off text changed or a newer pick happened. 3 failed calls: reverse geocode 503/throw/timeout -> not verified, never "verified". 4 reload: search v5 persistence unchanged; saved guard persists through it. 5 double tap: only the latest pick verifies. 6 manual beats auto: autofill never overwrites typing (saved-places rule kept). 7 Spanish: every new string has Colombian Spanish. 8 grants/schema: none. 9 pins: merged chunk name content-hashed, diff vs main lists only expected files. 10 adjacent suites: no sign-in/auth/payment file touched; only a listener on the client's auth event.

## Tests run
core 33/33 (node), combined 20/20 (node: packaging mismatch fails, merged chunk contains every fix, real drop-off handler text run against mocks for 7 hostile cases). Not run: browser, real Google, real phone, 320/390 light/dark by eye, search5.test.cjs / polish6 p6.cjs against the merged bytes.

## Retest cases for Max (every earlier block)
polish5: (1) update id: open editor, trigger focus + scheduled poll 3x -> no update loop, host id == manifest id. (2) Spanish / Colombia flag: no "$ USD" line anywhere (request, detail, history). (3) Passport Close reachable at 320 and 390 with 5 reviews, short card, keyboard. (4) Rides tile shows a dash, no review count.
search v4/v4a: (5) Moscow pickup: Vladivostok never shown or selectable. (6) Colombia pickup + typed Berlin drop-off (and stop): field error, ZERO create calls. (7) Pick places, reload: verified places restored, label-bound.
saved places: (8) pick a saved drop-off with coordinates: submit accepted, create carries lat/lng. (9) saved row without coordinates: note shown, submit refuses until picked from the list. (10) device CO, location in US: pickup stays empty with note. (11) sign out: ow_sp_hid_* removed. (12) "Smart Fit Las Palmas" vs ", Medellín, Colombia": one frequent row.
Known limits: saved rows created before this build have no country/coordinates in the production table, so they need a list pick until new rides refill them (only lat/lng are stored today).
