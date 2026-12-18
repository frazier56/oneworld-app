# CARFLOW3 (candidate, not released)
Build 20261218880000-carflow3. Direct parent: published main 24ab847a (build 20261218860000-drvsel1, includes PAYOUTPOLISH2, PICKUPNOW1 and DRVSEL1).
Carries all CarFlow2 work (80a4a10f) plus Max's seven CARFLOW2 holds. Car2 chunks are replaced by Car3 chunks:
Home-Car3.js, OwCarKit-Car3.js, Vehicle-Car3.js. Host index-WguBc3sX.js: only three token swaps (Home-ColorUs.js and Vehicle-YEEyl0E6.js in the dependency list and in the import(), 2 each) plus the build stamp.
patch/car2_to_car3.diff = exact change from the CarFlow2 chunks. patch/apply_cf3.py rebuilds Car3 from Car2 (asserts every anchor matches exactly once).
tests/: h.py, common.py, t1-t5 (regression), t6 (the seven blocks, hostile), serve3.py (serves the candidate over the live app chunks), shots.py.
