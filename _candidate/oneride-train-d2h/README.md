# Train D2h: location sharing ordered by the server

Fixes Max's HOLD on D2g (0a433be9). Root cause was D2g's design: client numbers came from device wall clocks.

Design
- No client clock or client number decides order. Server arrival order is truth; the server assigns the monotonic `version`.
- Explicit Stop and explicit Share are unconditional, applied in arrival order. Share ALWAYS records (new session, new version, even if already On). Stop ALWAYS sets Off and bumps the version.
- The only refusals of explicit commands: a repeat or older command number from the SAME tab (`stale_command`, retries), and an explicit Share by a device that has not seen a change made by ANOTHER device (`changed_elsewhere`).
- Automatic start/join carries the server version the client last saw and is refused (`changed`) if the version moved.
- Each tab sends explicit commands single-flight with its own counter (per-tab uuid + counter, no clock). The screen shows Off only after a confirmed server Off; a refusal or a newer On from another device makes the client show server truth.
- Publishes: session id + fix age in ms measured on the device, compared with the session start by the SERVER clock only (unchanged from D2g).

Files: `20261216f_oneride_train_d2h.sql` (+ rollback), `src/ow_share_core.js`, `build.js`, tests in `test/`.
Migration needs D2g's `20261216e` first. Rollback re-run of 20261216e restores D2g.

Tests: `test/sql_diff.test.js` (PGlite SQL vs JS model, all sequences), `test/checker.js` (real client core, two tabs + rider, per-run clock skew 0/+-120 s, random + mutants), `test/server_d2h.test.js` (101 jsdom cases incl. all D2e/D2f/D2g traces), `test/skew_traces.test.js` (Max's two traces on two devices with +-120 s clocks), `browser_trace.py` (real browser, 8 configs, slow-clock second device).
