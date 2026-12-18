# PRICING5 20261218620000-pricing5 (stacked on PRICING4 83972bf6, on main ec7d44ec)
Built by: python3 _candidate/pricing5/apply_pricing5.py  (inputs Request-Pricing4.js, PriceStepper-Loc1.js, SavedPlaces-Loc4.js; host+manifest stamped from main ec7d44ec, PICK6 Vehicle refs kept)
New chunks: Request-Pricing5.js, PriceStepper-Loc5.js, SavedPlaces-Loc5.js. Host u2 == app-version.json.
Tests (repo root): test_pricing4.mjs (21/21, grid 5280, 0 declines) | test_pricing4_oneway.mjs (11/11) | test_pricing5_blocks.mjs (26/26) | test_pricing5_blocks12.mjs (29/29) | test_loc4_static.mjs (17/17)
Hook tests (scratch dir with react@18 react-dom@18 jsdom; copy _candidate/location3/{harness.mjs,stub-index.js->index-DpAwH6VP.js}, SavedPlaces-Loc5.js, SavedPlacesCore-Loc3.js, test_loc4_hook.mjs, test_loc5_hook.mjs): 22/22 and 15/15. test_loc5_hook fails 6 asserts on SavedPlaces-Loc4 (reproduces Max's defects).
NOT run: real-browser Request-page matrix (EN light 390 / es-CO dark 320, creates, alias/update). The minified Request chunk needs a signed-in One ID session; no harness. Max's browser replay is needed. Function-level behaviour was tested by extracting shipped functions.
## Ten classes
1 Wrong state shown: one OWPSk() decides pin/add/unavailable/updating/calculating for the paragraph and OWPRL; failure never says Calculating.
2 Retry ownership: OWRCn/OWRCr and Retry onClick untouched.
3 Bad links: Google link built from validated ll or address text; neutral label never in a URL; unusable neutral field omits link.
4 Roles/return: ll comes from OWLL by role+scope, pin only if confirmed; swapped return puts neutral point in destination (tested).
5 Waze: current destination ll used directly; geocode fallback keyed to label|country, never for neutral labels.
6 Consent: ye (links) still hidden while OWPINU().
7 Races: startup one-shot per intent; timer cancelled/consumed by tap, mv, route change, newer intent, unmount; eligibility before kill()/setS/provider call.
8 Denied message: delayed auto cannot erase it (C test).
9 Stale refs/cache: 3 new chunk names, host u2 == manifest, PICK6 Vehicle refs kept, node --check all pass.
10 Money: fare grid 5280, 0 declines, USD unchanged.
