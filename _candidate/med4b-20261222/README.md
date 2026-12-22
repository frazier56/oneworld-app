# MED4b: a private photo's file closes too, or the app says where it is still visible (22 Dec 2026)
Not released. Client base: main 2acd11b6 (drv2). Build id not bumped. Replaces MED4 (server v5.2 and med4_patch.py): do not use those.

What happens when a member hides a photo or video (Private, Archive, or uploaded as Private):
1. The post is hidden. 2. The server looks for the file everywhere else. 3. Not used elsewhere: the file and its small copy move to private storage and the saved link is tried; only a refused link is reported as closed. 4. Used elsewhere: the file stays, nothing breaks there, and the member reads where ("Still visible in: a chat"). When that use ends, the next profile visit closes it. 5. Anything unknown is reported as "may still open" and retried.

Deploy order
1. SQL proof, then the migration (kept out of this public branch; in the orchestrator workspace: med4b/sql). One read-only function for the server. No table, policy or trigger changes.
2. Edge function `media-visibility` from server/edge/index.v53.ts (verify_jwt true). It is pinned to a commit of this branch. If it runs without step 1, nothing moves and every hide answers "pending".
3. Client: `python3 -I patch/med4b_patch.py <app-root>`; 15 edits, each must match once or nothing is written. Works on top of med5; no other build is needed.
Undo in reverse: client, server/edge/index.v51-ROLLBACK.ts, then the SQL rollback. Private files stay private; "Public" on a post brings them back with v5.1 as well.

Where the lookup reads: every table in public, rental_private and wasi_private, as it is on the day it runs (so new features are covered), except logs, queues, notices already sent, translations, secrets, repair copies and content reports. Media links live today in: media_posts, media_post_items, media_album_items, profiles, messages, jobs, events, rental_properties, sale_properties, rental_property_handoffs, one_world_promo_links.

Tests (made-up data; run one at a time, APP=<patched app root> SHOTS=<folder>/)
- server: `cd server && node --experimental-strip-types run.mjs core.v53.ts --v53` (87)
- browser: t/u.py in-use walks (120), t/l.py saved links (124), t/b.py (144), t/home.py (14), t/choices.py with MIX=<patched bundle> (86), t/social.py (290), t/smoke.py (24 pages). t/med5.py (125) needs its own fixture: run the copy in candidate/med5-music-look-20261222. The browser tests call the real server core through t/fn.mjs; BASE=<unpatched bundle>.
