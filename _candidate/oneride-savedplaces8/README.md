# SAVEDPLACES8 (build 20261218870000-savedplaces8)

Base: production main 24ab847a (build 20261218860000-drvsel1; includes PICKUPNOW1 and payout polish). Parent candidate: SAVEDPLACES7 200d2ed9 (Max HOLD).

Files
- Request-Sp8.js: Request chunk = released Request-Pickup1.js + SAVEDPLACES7 changes + SAVEDPLACES8 changes
  (three-way token merge: base Request-Pricing8.js, mine Sp7+patch, theirs Pickup1; clean, no conflicts).
- SavedHome-Sp8.js: saved-places block (SavedHome-Sp7.js + patch).
- index-WguBc3sX.js: ONLY the two Request-Pickup1.js references repointed to Request-Sp8.js, plus the u2 build stamp.
- app-version.json: 20261218870000-savedplaces8.
- tools/apply_sp8.py: the exact patch applied to Request-Sp7.js / SavedHome-Sp7.js (usage: apply_sp8.py src out request|savedhome).
- tests/t_sp8.py (+ base.py, t_sp7.py, maps12.js): Chromium suite. Run: ROOT=<tree> CACHE=<dir> python3 t_sp8.py [s1..s17]
- sql: unchanged from SAVEDPLACES7 (_candidate/oneride-savedplaces7/sql). The table is already applied in the hosted database.
