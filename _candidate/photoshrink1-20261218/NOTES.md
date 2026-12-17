# photoshrink1 (17 Dec 2026, 4:55 a.m. Eastern): nobody is told a photo or logo is "too big"

Lee's rule: auto-shrink before upload. Base: production main 9def689d (UATCAP6 live, build 20261218140000-uatcap6). Build 20261218150000-photoshrink1.

## What changed (index-WguBc3sX.js in place + app-version.json only; no new chunk, no schema/auth/payment/storage-policy change)
1. Profile photo upload `dW`: the "That photo is {0} MB. The limit is 5 MB" rejection is gone. Photos over 2 MB (and every HEIC/HEIF) are decoded (EXIF orientation applied via createImageBitmap from-image), drawn on a canvas at longest side 2048 px and encoded JPEG q.85 (steps down .75 / 1600px .7 / 1280px .6 until <= 4.5 MB). File name/extension/type follow the new JPEG. Photos <= 2 MB upload untouched (same File).
2. Promo logo upload `qU`: the "over 2 MB" rejection is gone. Logos over 1 MB are shrunk to longest side 1024 px (PNG stays PNG with transparency; if still > 1.9 MB it becomes WebP q.85/.7; JPEG stays JPEG). Logos <= 1 MB untouched.
3. Decode failure is its own message (EN/es-CO), never a size message: photo "We couldn't read that photo. Save it as a JPG or PNG and try again." / "No pudimos leer esa foto. Guárdela como JPG o PNG e inténtelo de nuevo."; logo "We couldn't read that image. Try a different PNG, JPG or WebP." / "No pudimos leer esa imagen. Pruebe otra PNG, JPG o WebP." A small undecodable file (<= old limit) still uploads as before; type checks unchanged.
4. Updater: `const u2` in index == app-version.json buildId (checker: check_build_id.py). Index edited in place like the other recent releases; only the two functions, the helper block, the logo-error mapping and u2 changed (apply_photoshrink1.py asserts each replaced string occurs exactly once).

## Tests (real exit codes, all 0)
- test_shrink.py: 38/38 in real Chromium 390 px, EN and es-CO, running the PATCHED dW/qU/helper extracted from the built index with a storage stub: small photo untouched; 15.7 MB PNG and 46.7 MB JPEG photos shrink (<= 2.6 MB JPEG, longest side 2048, aspect kept); EXIF orientation 6 big photo comes out portrait; 7 MB undecodable HEIC gives the friendly message and uploads nothing, message contains no size words; small undecodable HEIC uploads unchanged; unsupported type still rejected; logos: small as-is, 15 MB PNG with transparency becomes <= 2 MB WebP <= 1024 px with transparency kept, 40 MB JPEG logo shrinks, undecodable 3 MB logo returns decode (not size), GIF logo still type error; no page errors.
- smoke.py: SMOKE_OK. Patched index + manifest served over production main files, /, /rides, /uat at 390 px, en-US light and es-CO dark: no page errors, no overflow, manifest build id served.
- node --check index passes; check_build_id.py OK.

## Pre-answered Max questions
- Why index in place, no new chunk? The upload functions live in the index bundle (dW and qU are defined there); the lazy chunks only import them. Same release pattern as uatcap/returnlayout.
- Other 5 MB limits? HostProfile and PhotoDeck (host listing photos) still have their own limits; out of scope of Lee's ask (profile photos and promo logos only). Ask Lee if he wants them too.
- Storage buckets: profile-photos and media accept jpeg/png/webp already (webp was already in the logo type list); no policy change.
- Animated GIF profile photo over 2 MB becomes a still JPEG (documented trade-off); GIFs <= 2 MB untouched.
- Merge: edits index and app-version only; apply_photoshrink1.py re-applies on any moved main with a new build id: `python3 apply_photoshrink1.py <main_index> <out_index> <buildId> <builtAt> <out_version.json>`; then run check_build_id.py.
- Not verified: a real upload through the real app UI with real storage (needs sign-in; stubbed), HEIC decode on Safari, phones with very low memory.
