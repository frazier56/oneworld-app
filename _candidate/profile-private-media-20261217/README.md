# profile-private-media-20261217 (build 20261217100000-profileprivate)

Closes Max's one BLOCK on profile-combined3 (2d3d2a62): a private/archived post's photo was still fetchable by its exact public URL.

Design: public posts are untouched (public bucket, public URLs, no extra calls). When a post is made private or archived, its files are MOVED to the new private bucket `media-private` (same object name) by the edge function `media-visibility`; un-hiding moves them back. The owner gets 1-hour signed links (client-side `createSignedUrls`, allowed by an owner-folder select policy on the private bucket). Nobody else can read the private bucket.

Changes vs main bd996bdc: index-WguBc3sX.js (name kept; merged profile-combined3 index changes + this change), five profile chunks from combined3 (new hashed names, legacy-name files untouched), app-version.json. Index changes: `owSign` (sign hidden posts' urls inside jE), `owImgErr` (capture-phase error listener re-signs an own-folder public url that 404s, once per element), `owVis` now calls `media-visibility` instead of a direct update.

DB (applied, standing yes): bucket media-private (private) + policy "Owner reads own private media" (migration4_private_media.sql, rollback4.sql). Edge function media-visibility v2 (media-visibility.index.ts).
Hostile tests: client_unit_tests.js (node, 24 assertions).
Not changed: upload path (posts are created public). External-host media urls (about 314 of 630 posts, imported) are not in our bucket and cannot be moved.
