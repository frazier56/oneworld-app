# OneRide recent and frequent places (candidate)

Branch `candidate/oneride-saved-places-20261217`, from production main `bd996bdc`. Build id `20261217190000-savedplaces1` (index constant and `app-version.json` match, verified).
Not released. No database change. Nothing applied.

## What it does
1. Pickup fills itself from the phone's location about 0.35 s after the screen opens, only if pickup is empty, there is no pending ride and no saved draft. Reverse geocode picks a street address, else a street. Poor accuracy (over 150 m) or street-only shows "approximate, check the address". Permission denied or revoked (also mid-lookup) shows "Location is off, type your pickup address" and leaves pickup empty. Typing before the fix arrives always wins. A "Use my location" button redoes it by hand. Edit stays free.
2. Remembered places come from the member's own `ride_requests` rows (last 80, read-only select, RLS already member-own). Shown as one-tap rows under Drop-off whenever it has under 3 characters, and under Pickup once it is focused with under 3 characters.
3. Used 2 or more times in that role = "Frequent places" (count shown), ranked count then last used, max 5. Everything else = "Recent", last used first, max 5. Places merge by normalised name or within 60 m. The other field's current value is hidden.
4. "×" removes a place. Removal is saved on this device only (`localStorage` `ow_sp_hid_<user>`); a removed place returns only if used again later. Lists never write into the fields by themselves, so a late read cannot overwrite typing.
Privacy: the places are read only for the signed-in member. Nothing new goes to drivers or anyone.

## Files
- `SavedPlacesCore-*.js` pure logic. `SavedPlaces-*.js` hooks and rows. `Request-OWsp*.js` = production Request plus 4 anchor edits. Old `Request-OWloc1Ab.js` left in place.
- `apply_saved_places.py <built-root> [build-id]` re-applies onto any tree with the same anchors (polish6, search v4). It fails loudly if an anchor moved.
- `src/` sources, `core.test.mjs` (26 checks), `harness.mjs` (33 checks, jsdom + React; paths are /tmp scratch).

## Ten classes (one line each)
1 id match: index `u2` and manifest both `20261217190000-savedplaces1`. 2 CSS: only classes already in `index-1Hkh30z7.css` or inline style. 3 stale read: list is display-only. 4 503/timeout: small unavailable line + Retry, typing never blocked. 5 reload: restored pickup skips auto. 6 double tap: pick and remove are idempotent. 7 Spanish: every string has Colombian Spanish, tested. 8 permission: denied, revoked mid-lookup, no API all handled. 9 hard-blocks: no auth, payment, RLS, schema, fee, belts touched; new chunk only does one select. 10 hostile input: junk rows, 300-char labels, bad dates, bad storage all ignored.

## Not proven
Real phone permission prompt and real Google reverse geocode accuracy. Real member ride data. Full patched Request in a real browser (harness uses a mini host with the same wiring). Light/dark and 320/390 widths by eye. Ride record still stores only the label, not GPS coordinates. Drop-off pick carries no country guard (search v4 adds one; remembered places keep country/cs so it can use them).

## Optional later (not written, needs Lee approval)
Server-synced removal would need a new member-own-rows table `ride_saved_place_hides(member_id, place_key, hidden_at)` with RLS `member_id = auth.uid()` for select/insert/update/delete, plus a rolled-back disposable proof. No migration file included.
