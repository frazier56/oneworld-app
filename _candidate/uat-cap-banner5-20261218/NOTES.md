# UAT cap v5 + banner (build 20261218130000-uatcap5), base main d6cb125a (ride form returnlayout2, live). Replaces uatcap4 48e17ed8 (Max HOLD line 36441)
Max findings (both fixed as ONE class: every storage write and every deferred callback/rejection is guarded by the shift id AND generation it was started for):
1. pagehide in an OLD tab overwrote the stop intent of the NEWER shift (tab A closed after tab B started and was Ending). Now `setPend(sid,auto)` writes only when `sid` is still the STORED active shift and never over another session's pending End. Used by `onHide` and by `endShift`.
2. A late final-heartbeat REJECTION re-added the old shift's screen counts to the next shift. Now `restore(n,sid,g)` re-adds counts only while `alive(sid,g)` (same shift id and generation). Same guard on `beat()` rejection, on `beat()` error responses and on the final-beat error response (the old code dropped those counts for the same live shift; now kept). `begin()` also zeroes the screen counter so a new shift never starts with carried counts.

## Every async/deferred path in the clock, its guard, and the test that proves it (clock5.test.mjs, tests 1-27)
| Path | Guard | Test |
|---|---|---|
| loadHist response | day key + `own=st.sid` read at response | 1-4, 8 (unchanged) |
| beat() success | g, sid, endPending, seq order | 6, 7 |
| beat() rejection | `restore` (alive) | 24 (old shift not carried), 25 (same shift kept) |
| beat() error response | `restore` (alive); P0002 -> finish(sid,g) | 25 |
| finalBeat() success/error/rejection/outer catch | `alive` / `restore` | 23 |
| tryEnd + endShift continuation | sid+gen re-check after each await | 5, 10, 12, 13 |
| endLoop (serialized retries) | sid+gen re-check after sleep and after tryEnd | 12, 13 |
| finish() | sid+gen at entry; storage cleared only if still ours | 13, 21 |
| resume() select + resume of pending End | sid+gen (g0); pending honoured only for the stored shift | 11, 14, 15, 21 |
| tick()/watch()/timers | `st.sid`, `endPending`; timersOff on stop | 9, 5 |
| pagehide (`onHide`) | `setPend`: stored shift == this tab's shift, no other session's intent | 17, 18, 21, 22, 27 |
| manual/auto End intent write (`endShift`) | `setPend` | 16, 19, 20, 22 |
Unchanged and still passing: uatcap4 tests 1-20 (66/66), banner hidden only on /uat, banner 126 checks inside portal5 run.
Not changed on purpose: closing a tab does not end a RUNNING shift (server-side idle End would be a schema/RPC change, Lee to decide); start() in two tabs at once is not serialized across tabs (no cross-tab lock; server has one open shift per tester rule unverified).
INDEPENDENT of other candidates: all edit `index-WguBc3sX.js`; the only shared line is `const u2`. After another candidate releases first, apply this onto that tree: `python3 apply_uatcap5.py . <new id>` (works on any tree that still has the UAT chunk names clock-kFmB-you.js, UatPortal-B-0k7bQ5.js, UatBar-DArjkH78.js) or `python3 set_build_id.py <new id>`, then `python3 check_build_id.py` must print OK.
Files vs main d6cb125a: index-WguBc3sX.js (UAT chunk names, banner route test, u2 only; Request-Rc1Ca2kfgE.js reference intact, verified by word diff), app-version.json, new clock-6BTcCTSv.js, UatPortal-sFrbA8I_.js, UatBar-2KKB48Ga.js. No schema, no payment code, no server change.
Checker: check_build_id.py now treats a chunk as present if it is in the git HEAD tree (sparse working copies).
