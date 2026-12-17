# photoshrink2 (17 Dec 2026, ~5:25 a.m. Eastern): same-format size ladder, nobody is told a photo or logo is too big

Replaces PHOTOSHRINK1 2caf8b49 (Max HOLD, relay line 36539: a valid 4.2 MB transparent PNG logo got the decode message when the browser's canvas returns PNG for a WebP request). Base: production main 9def689d (UATCAP6, build 20261218140000-uatcap6). Build 20261218160000-photoshrink2 (distinct from 20261218150000-photoshrink1 and 20261218150000-commission8). Changes: index-WguBc3sX.js (in place, same as ps1) + app-version.json. No new chunk, no sign-in/payment/schema/storage-policy change.

## Class fix (both helpers, photos and logos)
One generic ladder `owPsLadder(first format, keep alpha)`: sizes/qualities in the SAME format first, then the other formats, stop at the first result at or under the target.
- Photo: JPEG 2048@.85, 2048@.75, 1600@.7, 1280@.65, 1024@.6, 800@.55, 640@.5, 512, 400, 320; then PNG 1024..256; then WebP 1280..320.
- Logo PNG: PNG 1024, 800, 640, 512, 400, 320, 256 (lossless, alpha kept); then WebP 1280..320. Logo WebP: WebP ladder, then PNG. Logo JPEG: JPEG ladder, then WebP/PNG. JPEG is never used for a source with transparency.
- The ACTUAL type the canvas returns is used (name extension and File type follow it). A type that comes back null, zero-size, throwing or as a different type (PNG for WebP/JPEG) is marked unsupported and its remaining steps skipped, so it costs one encode, not ten.
- Errors: "decode" ONLY when the image cannot be decoded (big undecodable file; small undecodable file still uploads as before). If this browser produces no usable encode at all: a file that was accepted before (photo <= 5 MB, logo <= 2 MB) uploads untouched; a bigger one gets a NEW message "This browser couldn't prepare that photo/image. Try another browser or save it as a JPG." (es-CO: "Este navegador no pudo preparar esa foto/imagen..."): no size words, never the old size rule. Nothing is ever rejected for size.
- Never enlarged: if the best result is >= the source and the source is already under the target, the original is uploaded.
- Animated GIF (photo path only; logo type list still rejects GIF): first frame as a still (createImageBitmap/Image decode the first frame); documented trade-off, same as photoshrink1.

## Tests (real exit codes, all 0; real Chromium 390 px)
- test_matrix.py: 77/77. Encoder modes: native, PNG-for-WebP, PNG-for-JPEG, PNG-for-lossy (WebP and JPEG), toBlob null, toBlob throws, zero-size blob, each against: 4.29 MB transparent PNG logo (Max's case), 8 MB transparent WebP logo, 48 MB JPEG photo, 12 MB decodable HEIC-simulated file, 12 MB undecodable HEIC-simulated file, tiny logo/photo/HEIC (never enlarged), 6.5 MB animated GIF (first frame red verified, second blue), 3.3 MB photo (uploaded untouched when no encoder).
- test_shrink.py (photoshrink1's suite, EN and es-CO): 38/38.
- test_es.py: 6/6 Spanish messages and GIF.
- smoke.py: SMOKE_OK (/, /rides, /uat; en-US light, es-CO dark; no page errors; manifest id served).
- node --check on the patched index; check_build_id.py: manifest == index u2.

## Pre-answered Max questions
- Native Safari canvas encoding, real HEIC decode on Safari and low-memory phones: not verified (synthetic canvas modes in Chromium).
- Real signed-in upload against real storage: not run (storage stubbed), same as photoshrink1.
- Host listing photo limits (HostProfile, PhotoDeck): out of scope (Lee asked profile photos and promo logos only).
- Why index in place? dW and qU live in the index bundle; lazy chunks import them. Same pattern as the uatcap and returnlayout releases.
- Merge/rebase: `python3 apply_photoshrink2.py <main_index> <out_index> <buildId> <builtAt> <out_version.json> [old_u2]` re-applies on any moved main (asserts each replaced string occurs exactly once); then check_build_id.py. If main moved after 20261218140000-uatcap6, pass the new u2 as the 6th argument.
