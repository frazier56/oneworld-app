# profile-combined3 (2026-12-17) - answers Max HOLD on f55d6e8d (combined2)

Parent: f55d6e8d (combined2). DATABASE MIGRATION IS NOT APPLIED (awaiting Lee). Not released.

## Max findings
1. BLOCKS media access - exact SQL left private thumbnails listable when the saved URL had a query string.
   FIXED in migration3_reorder_and_media.sql: new immutable helper media_url_object_name() strips ?query and #fragment (and /public|authenticated|sign/ prefix) before comparing; all four indexes and media_object_is_nonpublic() use it.
   Proof: proof_pglite.js (disposable PGlite, 45 assertions, 45 pass). Same suite run against the combined2 migration FAILS the query-string, fragment, thumbnail and item cases (proof bites). Covers clean/?query/#fragment URLs on cover, thumbnail and multi-item posts, anon / other member / owner, public control objects, reorder with capped list, other member reorder (0 rows).
   RESIDUAL (not closed, honest): the media bucket is PUBLIC. /storage/v1/object/public/media/<name> is served without evaluating the storage policy, so a non-public post's file is still fetchable by anyone who holds the exact URL (long random name, never listed). The policy only closes list/select/signed-URL paths for non-owners. Real closure = private bucket + signed URLs (client + data move). Decision for Lee; classify as not-fixed by this build.
2. BLOCKS warm update kept running the old World Feed chunk.
   FIXED: five changed chunks renamed to content-hashed names (WorldFeed-PUDt8xLx, Feed-ieUNh-gV0jvXqq, Home-6KR1Bef8, ConnectScreen-fuMxBsYo, PublicSocialFeed-QA29L5Xh). index-WguBc3sX.js keeps its name ON PURPOSE: the in-app updater refreshes it with fetch(import.meta.url,{cache:"reload"}); it now references the new chunk names. The old-name files are restored to production (56e256b5) bytes, so a client still holding the old app file runs a fully consistent old graph.
   Proof: cachetest_update_flow.py - old production build served with Cache-Control max-age=600, warm /feed (old WorldFeed executes), server flips to the candidate, the app's own update check fires and reloads: post-update resource entries = new WorldFeed only, old WorldFeed 0, no page errors.
3. Byte identity: the five new chunk files equal f55d6e8d's chunk bytes; app file equals f55d6e8d's with only the five names and build id (20261217015500-profilecomb3) swapped. So the 145 / 77 / 25 behaviour results Max recorded on f55d6e8d apply to the same code; they were not re-run by me (Max's harness is on his machine).
4. Browser sweep (my harness, mocked data) 390 and 320 wide, EN and ES, light and dark, /profile and /feed: 16 of 16 OK, no sideways scroll, 0 page errors, no old chunk requested, new World Feed loads.
