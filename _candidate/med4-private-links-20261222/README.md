# MED4 fixtures: private links (synthetic data only, no network)
Needs Node 22+, Python 3 with playwright and Chromium.
1. Put a checkout of branch `candidate/med4-private-links-20261222` in `./app` (or set APP). For the previous build, use main `6ab4f6f5`.
2. Server logic: `cd server && node --experimental-strip-types run.mjs core.v51.ts` (live version, 19 checks) and `node --experimental-strip-types run.mjs core.v52.ts --v52` (candidate, 27 checks; v5.1 fails the 8 new ones).
3. Browser: `cd t`, then
   - `COL=0 WALKS=0:2 python3 l.py`, `COL=0 WALKS=2:4 python3 l.py`: saved links, 31 checks per walk, record column missing
   - `COL=1 CORE=../server/core.v52.ts WALKS=0:2 python3 l.py`: with the record column and the v5.2 candidate
   - `COL=0 python3 b.py`, `COL=1 python3 b.py` (144 each), `COL=0 python3 home.py` (14)
   - previous build: `APP=<main 6ab4f6f5> WALKS=0:1 python3 l.py`, expected 10 of 31
The browser fixture calls the real core.ts through `fn.mjs`; buckets, signed links and the database are mocked in `m.py`.
On main 6ab4f6f5 and here, the select-several-posts mode cannot be opened (its long-press handler is not attached), so its save path is changed but not testable from the screen.
