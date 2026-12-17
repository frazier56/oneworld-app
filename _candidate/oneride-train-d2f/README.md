# Train D2f — per-interval sharing session (fixes Max's D2e hold: "Prior-session point after explicit Share again")
Cause: Stop then explicit Share again re-enabled the ride, so a publish issued in the PRIOR interval and delayed in flight was accepted afterwards.
Fix: `ride_share_start` issues a new `session_id` whenever sharing turns on (first start, driver change, explicit restart after Stop); auto start while on returns the same session.
`ride_share_location` now requires `p_session` equal to the current one (else "sharing session is stale", 55000); the point row carries it; `ride_driver_location_get` returns only a point of the current session.
Stop / ride end / driver change set session_id null and delete the point. Old 4-arg `ride_share_location` dropped.
Client: per-ride queue state keeps `sess`; publish sends it; a stale refusal drops the session and re-reads via `ride_share_start(false)`; the geo watch restarts when the session changes; Stop clears it.
Files: 20261216d_oneride_train_d2f.sql (+ _rollback, _proof), src/ow_share.js, build.js (reads D2e chunk at a4117625), test/server_session.test.js, browser_trace.py.
Tests: `ROOT=/tmp/d2f/repo/ node test/server_session.test.js old|new <chunk>`; browser: `python3 browser_trace.py <en|co> <light|dark> <390|320>` (needs an SPA server on :8765 and Playwright).
Release: only RideDetail-8xR8w93B.js, index-WguBc3sX.js (host, in place), app-version.json (outside _candidate/). DB migration 20261216d already applied live (proof rolled back first).
