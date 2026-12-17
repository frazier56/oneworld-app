# photoshrink3 (17 Dec 2026, ~5:55 a.m. Eastern): ONE final size gate before every upload

Replaces PHOTOSHRINK2 00b156e2 (Max HOLD, relay line 36561: a partly failing encoder produced 2,500,389 bytes at 1024x768 then null; the client uploaded them; storage 413; generic retry message). Base: production main 9def689d (UATCAP6, build 20261218140000-uatcap6). Build 20261218180000-photoshrink3 (distinct from photoshrink2 20261218160000, commission8 20261218150000, startpin1 20261218150000). Changes: index-WguBc3sX.js (in place) + app-version.json. No new chunk, no sign-in/payment/schema/storage-policy change.

## What changed vs photoshrink2 (class fix)
1. owPsFinal(file,best,o): the ONLY place a result is chosen. Eligible = <= the storage limit of that path (photo 5 MB, logo 2 MB, o.oldLimit) and > 0 bytes. Prefer the shrunk result unless the original is eligible, smaller-or-equal and already under the target. If the best result is over the limit and the original is over the limit too: {error:"encode"} (never upload). An original already within the limit is never rejected (uploads untouched).
2. Every exit of owPsRun goes through owPsFinal, including the catch path (an exception after some encodes keeps the best so far; `best` now lives outside the try). Only a failure to DECODE goes to the old "orig" path (decode message if the original is over the limit).
3. Call-site gates, right before the upload line in both helpers: dW (profile photos) `if(t.size>cW)` and qU (promo logos) `if(t.size>FU)` return the "browser couldn't prepare" message / "encode" code. So even a future helper bug cannot send an oversized file to storage.
4. Messages unchanged from photoshrink2: no size words anywhere, EN and es-CO.

## Tests (real exit codes; real Chromium 390 px; /tmp/ps3/work)
- test_gate.py (NEW, exhaustive state matrix): 706/706, exit 0. 2 languages x (8 photo inputs + 5 logo inputs) x 11 encoder behaviours. Storage stub returns 413 above the limit and counts every attempt. Asserts: zero attempts over the limit; any upload is <= limit and > 0 bytes with a url; no upload means a friendly message without size words (photo) or the right code (logo: encode, or decode for undecodable sources); a source already within the limit always uploads; undecodable small sources upload as before.
  Encoder behaviours: native (all succeed), null (all null), throws, zero bytes, PNG-for-WebP, PNG-for-JPEG, PNG-for-lossy (both), partial_null (first encode ok then null), first_big_then_null (Max's exact case: 2,500,389 bytes then null), bigger (every encode returns 6 MB), gif_type (returns an unusable type).
  Inputs: photo: 48 MB JPEG, 12 MB decodable HEIC-simulated, 12 MB undecodable HEIC, 6.5 MB animated GIF, tiny photo, tiny HEIC, 3.3 MB photo, 4.29 MB PNG as photo; logo: 4.29 MB transparent PNG (Max), 8.2 MB transparent WebP, tiny logo, 1.3 MB logo, 3 MB undecodable PNG.
  NEGATIVE CONTROL: the same suite against photoshrink2's index fails (e.g. photo46 bigger attempts a 6 MB upload; logoPng partial_null attempts 3.86 MB).
- Kept from photoshrink2 (rerun on this build, all exit 0): test_matrix.py 77/77, test_shrink.py 38/38 (EN and es-CO), test_es.py 6/6, smoke.py SMOKE_OK (/, /rides, /uat; en-US light, es-CO dark; ver photoshrink3).
- node --check on the patched index; check_build_id.py: manifest == index u2.

## Pre-answered Max questions
- Native Safari canvas encoding, real HEIC decode on Safari, low-memory phones: not verified (synthetic canvas modes in Chromium).
- Real signed-in upload against real storage: not run (storage stubbed with 413 above the limit).
- Host listing photo limits (HostProfile, PhotoDeck): out of scope.
- Why index in place? dW and qU live in the index bundle (same pattern as uatcap and returnlayout).
- Merge/rebase: `python3 apply_photoshrink3.py <main_index> <out_index> <buildId> <builtAt> <out_version.json> [old_u2]` re-applies on any moved main (asserts each replaced string occurs exactly once); then check_build_id.py. If main moved after 20261218140000-uatcap6, pass the new u2 as the 6th argument.
