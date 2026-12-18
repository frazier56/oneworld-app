# RIDFORM11 candidate (rider ride form, Lee's 11:01 p.m. UAT)
Base: main 7d441931 (MEDIATAP5). Build id 20261218430000-ridform11. Touches only: new Request chunk, host (chunk ref + build id), app-version.json.
Re-run on a newer main: `python3 _candidate/ridform11/apply11.py [BUILD_ID]` from the repo root (asserts exact-count replacements; refuses if already patched).
Changes (rider request screen only; no driver files, money, fee or price formula touched):
1 price box under the map removed (price lives only in "Suggested price"); toggles unchanged.
2 "first driver to accept" removed; counter-offer copy EN/es-CO under the price; "Based on car type • <class>" read from the selected driver(s) (highest class when several; omitted if unknown).
3 USD equivalent on the COP line, exchange rate on its own line (EN and es-CO); wraps, never overflows.
4 map 176 -> 212 px (+20%), as wide as the drop-off box, radius 16.
5 empty price text: small, dark red (light #9b1c1c, dark #f87171), weight 600, one line at 390/320.
6 stops: stable per-stop ids. A late address selection or edit for a removed stop can no longer land on another stop or be lost.
Tests: tests/ (Playwright, overlay server, multi-stop Maps mock). stops.py fails on main (late selection) and passes here.
