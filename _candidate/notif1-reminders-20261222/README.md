# NOTIF1: notification reminder every 10 minutes (candidate, 22 Dec 2026)
Base: main fc4bbc53 (med5). Patch: `python3 -I patch/notif1_patch.py <app-root> [--check]`, 4 edits in index-WguBc3sX.js, each must match exactly once. Build id not bumped.
Also applies on SAFE1 and on DRV2 (checked: 4 of 4 edits, syntax ok).

Before: the card showed at most once an hour, and never in the installed app (the app has no browser Notification, so it thought notifications did not exist).
Now: it comes back after 10 minutes of use (visible tab) since it was last shown or closed; also in the installed app, through the push plugin.
It waits, then shows: sign-in, sign-up and setup screens (lock1's rule, now one shared function), dialogs, typing, camera, card or ID frames, uploads, ride alert cards, ride request pages, a ride that is open, about to start or running (one small read of the member's own rides, only when the card is due), checkout, contract, apply, posting and listing forms, Settings.
Blocked by the phone: says so and how to allow it. "Open settings" appears only when the app has the OwSettings plugin (native/OwSettingsPlugin.java, not compiled, not in any app build).
iPhone browser without Home Screen: quiet. Turned off by the member in Settings: quiet.

Tests (mocked, fake clock), one at a time, from t/: needs h.py beside m.py, a checkout of the branch in APPD, base.js = main's bundle.
- `python3 suite.py 1` 43 checks, `python3 suite.py 2` 51 checks, `python3 tabs2.py` 2 checks, `python3 shots.py` 72 screens (feed, OneJob, a not-found page; 320/360/390/412, EN and es-CO, light and dark).
