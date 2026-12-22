# PROF1 fixture, 22 Dec 2026
Branch candidate/prof1-profile-nav-20261222, from main 6ab4f6f. Files changed: index-WguBc3sX.js, WorldFeed-TfFrost2-ts2.js. Build id not changed; whoever releases must bump it.
Synthetic people and mocked server only. No account or key needed.

Apply:   python3 prof1_patch.py <app-root> --check   then without --check
         27 edits, each must match exactly once, otherwise nothing is written. If MED4 or MED5 moved an anchor it stops and names the edit.
Needs:   python3, playwright with chromium, pillow. Run from the t folder.
Before:  APPD=<copy of main 6ab4f6f>   After: APPD=<patched copy>   optional SHOTS=./out/ (keep the last slash)

APPD=<app> python3 r1.py            routes for photo/name and footer, own and other, six account shapes; logs COMING-SOON if it ever paints
APPD=<app> python3 fr.py after      frames during your own name and footer taps
APPD=<app> python3 fro.py after     frames when tapping someone else
APPD=<app> python3 ptr.py           real pointer taps on photo, name, details, footer, and Back
APPD=<app> python3 links.py         27 old and current links, signed in and out
APPD=<app> python3 misc.py          each app footer, public view, slow session, admin (its own pointer lines fail: the opening splash covers the page; use ptr.py)
APPD=<app> python3 out.py after     signed-out footer
APPD=<app> python3 foot.py after    footer size, 320/390, EN/es-CO, light/dark, photo/initials/no photo
APPD=<app> python3 smoke.py         24 page loads
APPD=<app> OLD_MAIN=<any older main bundle file> python3 reg_b.py | reg_home.py   earlier photo checks (144 and 14)

Expect: before = COMING-SOON after footer from /social/p, OneSocial shell in frames, circle 25 px (feed) and 29 px (apps). After = none, 40 px.
Run one script at a time; two together ran this workspace out of memory.
