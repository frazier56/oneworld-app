# Train D2i: the screen follows the server (fixes Max's two D2h findings)

Base: D2h `a91b74d302c06e26388b5f9b04f33c08d59d5383`. Client-side only, plus ONE read-only function (`ride_share_state`; no table, column, policy or existing function changes).

1. **Reload re-sent a Stop.** An explicit Share/Stop is the driver's intent for that document and that tap. `owShBoot` drops any stored pending Stop on load; nothing stored is ever re-sent under a new id. Retries inside the same document still reuse the original command id. The mount effect no longer calls `owShRetry`.
2. **Stale Off, no Stop control.** `owShRead` (read-only `ride_share_state`) runs on load, on focus, on visible, on online and every 5 s while the page is open (polling: the sharing table has RLS with no policies, so Realtime is not available). A reply is applied only if its version is higher than the highest seen; a failed read changes nothing. If the highest version seen is On and this document has no Stop of its own in flight, the screen stops claiming Off.
3. Same two classes elsewhere: the rider map (`OwLiveMap`) already polled every 6 s + visibility; it now also refreshes on focus and online. No other screen persists a pending command or caches sharing state (Home presence is the separate online/away feature).

Why a migration: `ride_share_start(force=false)` can START sharing, so it cannot be used as a read. `20261216g_oneride_train_d2i.sql` adds `ride_share_state(p_request)` (stable, security definer, same reply shape). Rollback: `20261216g_oneride_train_d2i_rollback.sql` (drop function). If the function is missing the client simply keeps what it has (reads fail quietly); nothing is wiped.

Build: `node build.js` (reads the D2h chunk from git, replaces the core block, patches the OwShare effects and the OwLiveMap listeners, new chunk name + host + `app-version.json` buildId).
Tests: `test/d2i_ui.test.js` (jsdom + real OwShare/OwLiveMap: both findings, EN/CO, poll/focus/visible/online, 503 reads, late read, rider map), `test/checker.js` (new first-class events `reload` with pending command, `restart` = second-device restart, `read`; new invariants D4 stored Stop re-sent, D5 stuck on Stopping; mutants oldmount/noread/noreconcile/bootkeep/readdowngrade all caught), `test/sql_diff.test.js` (adds `state`), `browser_trace.py` (real browser, adds both traces). All prior traces kept.
