# profile-private-media2 (build 20261217130000-profileprivate2)
Fixes for Max's HOLD on 874cc52a. Edge function media-visibility v3 (deployed), journal table media_visibility_journal (applied, rolled-back proof first), client: index-WguBc3sX.js only (name kept).
Handler tests: node --experimental-strip-types handler_tests.mjs (needs mv.mts = media-visibility.index.ts minus the createClient import line). Client tests: node client_tests.cjs.
Known limit: a previously cached exact public URL cannot be purged instantly (Smart CDN invalidation); hide therefore stays PENDING until a no-cache HEAD on the old public URL is denied.
