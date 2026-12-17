# Train D2b (combined D1 + D2a + D2b)
- patches/*.js: exact-string patches on the built chunks (run in order: places, price, data, vehicle, drivers, home, request, ride), then finalize.js (renames changed chunks by content hash, new host, shim, build id, app-version.json).
- test/*.test.js: hostile tests (jsdom + React). `node X.test.js old|new`. sweep.py/banner.py: headless Chrome sweep (EN/CO, light/dark, 390/320) with fixtures.
- 20261216b_oneride_train_d2b.sql: NOT applied.
Build id: 20261216233000-traind2b
