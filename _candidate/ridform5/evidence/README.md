# RIDEFORM5 evidence (build 20261218240000-ridform5, base main 6c3e65a0, parent d946db0a)
Runs (actual results, all exit 0 unless stated):
- state_matrix.test.mjs on shipped chunks: PASS 1993 FAIL 0 (state_matrix_new.log)
- f5.py (new quote-state suite) NEW build: 4 configs x 75 = 300 PASS, 0 FAIL (en light 390, en dark 320, es light 360, es dark 320) (f5_new_cfg0-3.log)
- f5.py on OLD d946db0a (red-before), 2 configs: 33 checks each, 17 FAIL each (f5_old_cfg0, f5_old_cfg2)
- RIDEFORM3 suite t4.py on NEW: 135 PASS 0 FAIL (rf3_t4_new.log). t7 prints no PASS lines (script prints counts only for its own asserts; exit 0).
- RIDEFORM4 hostile suite f4.py on NEW: 92 PASS 0 FAIL (rf4_hostile_new.log)
- apply5.py re-run from d946db0a reproduces all four blobs byte for byte.
NOT run by builder: Max's partial-duration.cjs runner and the 110 draft / 82 resolved-submit / 32 updater fixtures live in Max's workspace (not reachable from the builder). f5.py sec1 covers the same four missing/zero duration cases with two trusted taps and zero creates; Max replays his own.
## Ten classes
1 late reads: old-key responses cannot change new quote or cache (f5 sec4, both orders).
2 failed calls: terminal failure, ZERO_RESULTS and deadline settle to one Retry, busy false, zero creates (f5 sec2).
3 reload/resume: draft behaviors unchanged (RF3 135, RF4 92 green).
4 double actions: pending Send and double taps zero creates; Retry starts one lookup (f5 sec2/sec4).
5 manual beats auto: typed My price offer kept across modes and recovery.
6 EN and es-CO, light and dark, 320/360/390: all f5 configs.
7 resume overwrites: drafts untouched (RF4 hostile).
8 new columns/grants: none; client only.
9 pins: exact blobs below; node --check passes; diff list ride-form chunks only.
10 adjacent suites: sign-in, payment, auth, Feed files untouched (diff list).
