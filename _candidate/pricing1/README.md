# PRICING1: OneRide suggested price recalibration (client only)

Build id: 20261218500000-pricing1. Base: main 153c192f (TILESFROST2). Candidate branch: candidate/oneride-pricing-20261218.

## Released files (blob hashes, everything else byte-identical to main)
- Request-RidePrice1.js  086e0fa15d21d6f47e00520be277c3cd65d67abc  (new; patched copy of Request-pxkA_5r0.js, which stays live and untouched)
- index-WguBc3sX.js  ad44e4c6214e2cbb754bc4e6b1f886affdc62064  (two edits: mapDeps entry and lazy import now point to Request-RidePrice1.js)
- app-version.json  ad5c5ef4e738e9cfb7ef49b19def132e88d2bfc5
- data-i6rylKAl.js unchanged (36e3f86c...), Request-pxkA_5r0.js unchanged (1a5eca7e...): rollback = point the two host references back.
Not released: _candidate/pricing1/* (tests, this file).

## What changed (Colombian pesos only)
Fare engine now local to the Request chunk (the old shared engine in the data chunk is untouched, and still serves anything else):
raw = (base 5,000 + 2,600/km + 180/min [+ 40,500 airport fee]) x demand; floor 10,000; times class multiplier; rounded to 1,000.
Class multipliers: regular 1.00, comfort 1.35, small SUV 1.85, large SUV 2.10, van 2.30 (were 1, 1.25, 1.45, 1.8, 2).
Luxury: max(class x 1.2, 1.55) (was x1.7 flat).
Airport fee applies when pickup, stop or drop-off text matches Jose Maria Cordova / JMC / Rionegro airport / MDE. Olaya Herrera does not match.
Demand x1.10: Mon-Fri 06:00-09:00 and 16:30-19:30; Fri and Sat 21:00 to 03:00 the next morning (Bogota time, uses the pickup time the rider chose). Traffic is already in the minutes (Google duration_in_traffic at pickup time).
USD / other currencies: engine, multipliers, no airport fee, no demand: identical to live (tested over a grid).

## Not touched
Database, RPCs (no server side fare exists; ride_request_create accepts any offer up to 100,000,000), payment/Stripe code, 8.99 fee, Arena, auth, OneScore, driver/rider privacy lines (rider sees only the price they pay; driver sees only what the driver receives; 80/20 split unchanged).

## Verify
node _candidate/pricing1/test_pricing.mjs  -> 49 passed, 0 failed.
Syntax: Request chunk and host pass node --check as modules.
