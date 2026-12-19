# CarFlow7 (candidate/oneride-carflow7-20261219)
Base: main 87ade305 (rideqr2) + the CarFlow6 car-flow lineage (dcd7d77d), fixing Max's CARFLOW6 HOLD (MAX-20261218-CARFLOW6-DCD7D77D-HOLD).
Chunks: Vehicle-Car7.js, Home-Car7.js, OwCarKit-Car7.js (patch/apply_cf7.py rebuilds them from dcd7d77d's *-Car6.js: `apply_cf7.py SRC OUT`).
Host: index-WguBc3sX.js swaps Home-ColorUs.js->Home-Car7.js and Vehicle-CarSum1.js->Vehicle-Car7.js (host embedded build id + manifest both set to the same stamp) (2 each). app-version.json build 20261219063000-carflow7.
The one-card summary + Change (CARSUMMARY1's feature) is already in this Vehicle lineage (data-ow ride-car-summary / ride-car-edit = Change), so Vehicle-Car7 replaces Vehicle-CarSum1 without losing it.

## Severe 1 - owSaveCar
- one structured attempt {owner, kind, id, fields, rc: pos|zero|lost|conflict|pg} returned with every "unconfirmed".
- ambiguous write (lost/unevaluated reply, zero rows, 23505) + failed owner read => {t:"unconfirmed"} => the existing read-only hold (form inert, Check again only).
- Check again (PC) reads only, then judges the row against the attempt: pos receipt + same id, or every normalized field match (same id for Edit; the row now there for Add) => Saved; same id with other fields => shown as current, "Nothing was overwritten"; other id => that car; absent => Add. A lost Add without an id never confirms an arbitrary row.
- Edit with a healthy read but row changed since: {t:"newer"} shown, not overwritten; row unchanged since before the attempt => plain retry allowed.
- Insert-only Add and owner+id Edit scopes unchanged. No row-version column exists in the owner read (data-i6rylKAl.js selects id,year,make,model,colour,plate,verified_at,service_type,operation_card); adding one is a schema change => not done. Identity guard = owner + exact id + field match.
## Severe 2 - photos
- ee gets `held` (the unresolved Save hold) and is keyed by car id (remount on confirmed id change); owOk/owRdy/send/OWRS unk include it; PhotoDeck onChange wrapped (dropped unless the section is open for this car now); capture guard blocks a late chooser return (before draft/upload/sign/review). OwApply + OWX2 wrapped in OwHoldBox (inert + capture guard) during the hold.
## Class sweep (write then read-back)
owSaveCar FIXED; PC (Check again) FIXED; P/owDelCar (remove) already compliant (receipt vs read separate, ambiguous+failed read => unknown hold); ee owCheck submit (own unk hold) compliant; OwApply send/owAttSet/ride-platform-verify (structured attempt, Check again; Max PASS in CF6) compliant; OwReq create/cancel class request FIXED (ambiguous failure blocks another write until a read succeeds); ride_driver_extras_save (absolute idempotent set, read-back, unknown says check) left; storage upload (unique path, upsert:false) left; classify/search RPCs are reads.
## Known gap (inherited)
Immediate reload after optimistic screenshot Remove can restore the draft before the IndexedDB delete settles: needs a synchronous tombstone, not cheap. NOT fixed.
