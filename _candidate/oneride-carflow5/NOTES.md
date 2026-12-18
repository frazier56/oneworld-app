# CARFLOW5 (candidate, not released)
Build 20261218996000-carflow5, parent = published main d7f755ae (build 20261218995000-payoutclean1). Carries CarFlow4 (1cc3647f) plus Max's two CARFLOW4 holds. Car4 chunks are replaced by Car5 chunks: Home-Car5.js, OwCarKit-Car5.js, Vehicle-Car5.js.
Host index-WguBc3sX.js: the same swaps as CarFlow4 (Home-ColorUs.js -> Home-Car5.js and Vehicle-YEEyl0E6.js -> Vehicle-Car5.js, 2 places each) plus the build stamp. Nothing else.
patch/apply_cf5.py rebuilds the Car5 chunks from the Car4 chunks (asserts each anchor matches exactly once).

## Block 1: the reservation compares in the same transaction
`owDraftPut` now stores the file signature (sg) on the draft record next to the revision (rev). `owAttSet` runs ONE readwrite transaction: it reads the stored draft and compares (a) the durable revision the sender knows (`owDraftRev`) and (b) the file signature. Mismatch -> `{s:"stale"}`: nothing is written, the newer draft is untouched, and `send` does nothing remote (same "saved pictures changed" message as nodraft). Match -> existing / committed as before.

## Block 2: removal reconciles on every outcome; Add is insert-only; Edit is by id
- `owDelCar` throws on ANY error (it no longer reads back and swallows). One atomic DELETE with owner_id AND id.
- `P` ALWAYS reads the owner's row back after the delete, whatever it answered (receipt, zero rows, error, held reply): missing -> Add; same id -> still saved; different id -> that car is shown with a note ("a different car is saved now"), never Add; read failed -> unresolved lock (no Add). `PC` (Check again) shows the same note for a different car.
- `owSaveCar` replaces the owner-keyed upsert: Add = INSERT only (23505 or a row on readback -> {exists}: show that car, write nothing); Edit = PATCH with owner_id AND the explicit vehicle id (zero rows -> gone/other after a readback). A lost reply counts as saved only when the readback holds exactly what we tried to save.
## Pre-existing (not changed)
The owner-keyed upsert in the shared data chunk (data-i6rylKAl.js `g`) is still there for any other caller; this page no longer uses it.
