# UAT cap v6 (build 20261218140000-uatcap6), base main e9426d1a (uatcap5 live). Fixes Max's UATCAP5 MINOR (relay line 36474)
Finding: in beat(), the older-sequence return ran BEFORE the same-shift error handler restored its screen counts, so a late 503 from an older heartbeat lost the counts (fixture: two visits). The thrown path already restored them.
Fixed as a CLASS: ONE decision table in beat(); `live` (same shift id AND generation) and `ord` (reply not older than one already applied) are computed once, and counts are restored for a LIVE shift BEFORE any discarding of an older reply's time/state result.

| beat outcome | live matching shift | different shift / generation |
|---|---|---|
| success, in order, not ending | time/state applied; counts were delivered, nothing re-added | result discarded, counts not re-added |
| success, OLDER than an applied reply | result discarded (clock stays monotonic); counts delivered, NOT re-added (no double count) | discarded |
| success while a stop is in progress (ending) | result discarded; counts delivered | discarded |
| error response (not P0002), in order | counts restored first | dropped (never added to another shift) |
| error response, OLDER than an applied reply (Max MINOR) | counts restored first (was lost) | dropped |
| error response while ending | counts restored (same live shift; harmless, begin() zeroes the next shift) | dropped |
| P0002 (ended on server), in order, not ending | shift finished | ignored |
| P0002, OLDER or ending | ignored (shift kept) | ignored |
| thrown / network | counts restored | dropped |
finalBeat (manual End's bounded report): success/error/rejection/outer catch already used alive/restore (unchanged).

Tests (all real exit codes): clock6.test.mjs = uatcap5 tests 1-27 + new 28-35 (older 503 after newer success; older success no double count; older P0002 ignored; in-order live P0002 finishes; error response while ending; late error RESPONSE from the old shift; older thrown; in-order regressions; begin zeroes counts) = 103/103 on the new chunk. The uatcap5 chunk fails the Max-minor test (proof the test bites). Real Chromium portal suite (portal6.run.txt): see file.
Files vs main e9426d1a: index-WguBc3sX.js (only the three UAT chunk names and u2; Request-Rc1Ca2kfgE.js reference untouched, word diff verified), app-version.json, new clock-kHXW-khX.js, UatPortal-pfBjt6F_.js, UatBar-dbRroh5-.js. No schema, payment or server change.
Merge: all candidates edit index. After another release: `python3 apply_uatcap6.py . <new id>` (works on any main that carries the uatcap5-or-later UAT chunks; derives current names from the index) then `python3 check_build_id.py` must print OK.
Not changed on purpose: closing a tab does not end a RUNNING shift (server-side idle End = schema/RPC change, Lee to decide); two tabs starting a shift at the same time are not serialized (no cross-tab lock).
