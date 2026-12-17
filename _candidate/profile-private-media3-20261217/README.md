# profile-private-media3 (build 20261217160000-profileprivate3)
Fixes for Max's HOLD on eb93faa9 (profile-private-media2). Client: index-WguBc3sX.js only (name kept) + app-version.json. Edge function media-visibility v4. No schema change (journal table unchanged; migration5_journal.sql / rollback5.sql copied for reference).
Tests: handler_tests.mjs (needs mv.mts = media-visibility.index.ts minus the createClient import line; run node --experimental-strip-types) 66/66; client_tests.cjs 25/25 (reads ../index-WguBc3sX.js).
Known limits: a previously cached exact public URL cannot be purged instantly; hide stays PENDING until a no-cache HEAD on the old public URL is confirmed denied (400/403/404). No real-storage timing test (no service key here), no browser/device run.
