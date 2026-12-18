# RIDFORM12 candidate (RIDFORM11 + Max class-basis fix; rider ride form, Lee's 11:01 p.m. UAT)
Base: main 7d441931 (MEDIATAP5). Build id 20261218440000-ridform12 (RIDFORM11 d747cf47 was held). Touches only: new Request chunk, new Home chunk, host (chunk refs + build id), app-version.json.
Re-run on a newer main: `python3 _candidate/ridform11/apply11.py [BUILD_ID]` from the repo root (asserts exact-count replacements; refuses if already patched).
Changes (rider request screen only; no driver files, money, fee or price formula touched):
1 price box under the map removed (price lives only in "Suggested price"); toggles unchanged.
2 "first driver to accept" removed; counter-offer copy EN/es-CO under the price; "Based on car type • <class>" read from the selected driver(s) (highest class when several; omitted if unknown).
3 USD equivalent on the COP line, exchange rate on its own line (EN and es-CO); wraps, never overflows.
4 map 176 -> 212 px (+20%), as wide as the drop-off box, radius 16.
5 empty price text: small, dark red (light #9b1c1c, dark #f87171), weight 600, one line at 390/320.
6 stops: stable per-stop ids. A late address selection or edit for a removed stop can no longer land on another stop or be lost.
Tests: tests/ (Playwright, overlay server, multi-stop Maps mock). stops.py fails on main (late selection) and passes here.

RIDFORM12 changes over RIDFORM11 (Max HOLD MAX-20261217-RIDFORM11-D747CF47-HOLD):
7 class basis: OWCB carries raw recognized-class provenance (r) per (class, luxury) group; OWCTf reads the SAME winning OWOP entry as the price p (first max in existing OWOP order); basis omitted when the winning group has only unknown provenance. Fare maths, selected driver ids, route and wire offer untouched.
8 OneRide Home copy (EN + es-CO, Home chunk): rider picks a driver and sends a suggested offer; the driver can accept or counter (how-it-works step 2 and the Need a ride card).
9 Send button is disabled while the outbound (or return) price is calculating/retrying/stale (existing owQs states); stays enabled for Check again; submit logic unchanged.
Note: the Home chunk English keys changed, so de/ru/zh/pt fall back to English for those two lines (pre-existing dictionary keyed by English text).
