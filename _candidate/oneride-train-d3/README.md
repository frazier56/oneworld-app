# Train D3: navigation hand-off, rider live map, Share trip, live-traffic route preview
Based on D2e (a4117625). Build 20261217040000-traind3. `node build.js` rebuilds the chunks from git (names.json lists them).
Migration 20261216c_oneride_train_d3.sql (APPLIED 16 Dec, see project doc ONERIDE_DB_APPLIED item 6), rollback + assertions_d3.sql (rolled-back proof).
Tests: `ROOT=/tmp/d3/ node test/{ride,page,price}.test.js` (118 / 45 / 36). D2e: `server_stop.test.js new <ride chunk>` 50/0.
Public page /trip/<token>: noindex, no-referrer, POST RPC (not cacheable), answers nothing unless the ride is live and D2e sharing is ON.
Not built: native background tracking (web stops publishing when the app is in the background).
