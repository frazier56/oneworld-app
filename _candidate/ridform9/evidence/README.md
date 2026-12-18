# RIDFORM9 evidence (local, synthetic; no live DB, no live run)
- sql_proof.txt: local Postgres 16 stand-in, one transaction, rolled back. Band returns driver-net only (keys lo,hi,net). COP and cents precision, endpoints inclusive, one minor unit outside rejected with RB001 (no quote row, no post), tiers 0.20 and 0.10, equal driver projections with different rider totals (0.02 vs 0.03), fuzz of 12,080 amounts: booked gross always gives the driver >= the countered net and one step less gives less. Legacy Ask, accept, decline unchanged. Rollback file restores the live function.
- driver_suite.txt: 336/336 (EN 390 light, es-CO 360 dark, es-CO 320 light, EN 320 dark).
- rider_run8.txt 63/63 and rider_drafts_mixed.txt 87/87: RIDFORM8 rider suites re-run on this build (rider chunk unchanged, same hash Request-XgmcvA-9.js).
- extra_checks.txt 28/28: distinct return day, driver-class picker round trip, warm and cold refocus.
- bceee7edd56de170809c5888b6cc6f8944cb642b  RideDetail-YKWD5au2.js 7987be5ff7806e4747c07e86e6a6e25d72b8f955  index-WguBc3sX.js 
