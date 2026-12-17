# integrated1 (20261218033000-ridesintegrated1) on combined3d 6eaa2feb
A. attackfix 06a2ce62 (requestform7 0a70fe05 + route-keep) merged into ONE Request chunk by tokenised 3-way (base prod f9ad9338). Same for PriceStepper (clean merge). One conflict (PriceStepper import) resolved by build. One index ref set; index == manifest.
B. return date/time + structured pet/needs persisted in draft AND pending record, validated on hydrate (owDK); two-leg total = outbound estimate + return leg's OWN reversed-route estimate at the chosen return schedule (no 2x anywhere; "Calculating the return…" until it exists).
C. in-flight denial -> state denied -> "Location is off…/La ubicación está apagada…"; Pickup never filled. Reset-to-prompt/stale stay silent idle.
D. driver open-offer payout stays UI-gated (unchanged from 3d). No server/schema/RLS/payment/passport change.
Tests: integrated.test.mjs (33), integrated.combined2 (37), integrated.saved (29), search 43, pickup 22, driver 25, consent 7, core 33, browser.run.py (Chromium 320/360/390 EN/ES light/dark). Build: build_integrated1.py <repo> <id> <dir with rq_old/rq_new/ps_old/ps_new = prod+attackfix chunks>.
NOT RUN: polish6 192-case suite and the ten BASIC checks 1-5,7-9 in the real authenticated app (attacker-owned); real Google Places ranking (mocked).
