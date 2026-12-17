Profile private media v5 (build 20261217200000-profileprivate5). Base e173b663.
NOT DEPLOYED: edge v6 (media-visibility.index.ts) needs migration6_delete_tx.sql applied first (the apply prompt could not be shown and was cancelled; not retried). Deploying v6 before the RPC exists makes delete fail closed (row kept).
Rollback: edge = media-visibility.v5-ROLLBACK.index.ts; db = rollback6.sql.
Tests: node --experimental-strip-types handler_tests.mjs (needs mv.mts = index.ts minus createClient import line) 123/123; node client_tests.cjs (run from this folder) 36/36.
Not done: Max item 7 (copy shared file into private storage for the hidden post); cross-isolate write fence (only in-isolate per-user serialization); real storage/browser/device proof.
