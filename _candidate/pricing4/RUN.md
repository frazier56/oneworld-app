PRICING4 (build 20261218600000-pricing4) on main ec7d44ec.
Inputs for apply_pricing4.py are Request-Pricing3.js and SavedPlaces-Loc3.js from candidate/oneride-pricing3-20261218 (765de68f); they are NOT shipped here.
Tests (repo root, node 22): node _candidate/pricing4/test_pricing4_blocks.mjs ; test_pricing4.mjs (pricing grid) ; test_pricing4_oneway.mjs ; test_loc4_static.mjs
Hook tests: scratch dir with react@18 react-dom@18 jsdom; copy _candidate/location3/{harness.mjs,stub-index.js->index-DpAwH6VP.js}, SavedPlaces-Loc4.js, SavedPlacesCore-Loc3.js, _candidate/pricing4/test_loc4_hook.mjs; node test_loc4_hook.mjs
Not run: real-browser matrix (no browser harness for the minified Request chunk in this one-shot).
