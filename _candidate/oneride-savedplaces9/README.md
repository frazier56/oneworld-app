# SAVEDPLACES9 (build 20261218990000-savedplaces9)

Base: production main 76d8c79b (build 20261218980000-payoutlabel3; includes PICKUPNOW1, DRVSEL1/2, payout labels 2/3, VERIFIED3 and its Request-Ver3s.js).
Parent candidate: SAVEDPLACES8 cbbc1022 (Max HOLD: saved provenance classified a label by text for the whole form).

What changed
- The global Set of saved TEXT is gone. Saved provenance is now per-role selection state: pu, dr, and per-stop-id (OWsid) entries {l: label, r: revision}.
- A role counts as "saved" only while its entry exists AND the field still shows that exact label.
- Independent edits clear that role's saved state even when the text ends up equal: typing in Pickup/Drop-off/Stop, an autocomplete selection in any role, the "places" pick, GPS fill, pin unpin, last-pickup restore. Draft/pending restore and sign-out/owner change reset all state.
- A saved geocode guard (id "saved") is deleted from the role when that role is edited independently, so saved coordinates cannot come back when the text is typed back.
- Route swap (return trip) swaps the Pickup and Drop-off entries; stop entries are keyed by stable stop id and follow reverse/removal.
- Delayed provider results (Pickup and Drop-off reverse geocode) are invalidated by a per-role selection revision as well as the old text/counter checks.
- Draft, last-pickup and pending-submission serializers (OWSHgg, OWSHrec, draft effect, last-pickup effect) use the per-role state.

Files
- Request-Sp9.js = live Request-Ver3s.js (Pickup1 + VERIFIED3 edits) + SAVEDPLACES8 saved-places code + SAVEDPLACES9 patch. Proven order-independent: tools/merge_upstream.py (replays the upstream Pickup1->Ver3s edits onto the Sp8 chunk, then tools/apply_sp9.py) gives byte-identical output to applying the upstream edits onto Request-Sp9.
- SavedHome-Sp8.js (unchanged from SAVEDPLACES8; not live yet, new on main).
- index-WguBc3sX.js: ONLY the two Request-Ver3s.js references repointed to Request-Sp9.js, plus the u2 build stamp.
- app-version.json: 20261218990000-savedplaces9.

Shared files at release: the host index-WguBc3sX.js and the Request chunk are also edited by CARFLOW4 and other candidates. Re-apply on the newest main at release (merge_upstream.py replays whatever changed in the live Request chunk).
Database: unchanged. public.ride_saved_places exists (SQL in _candidate/oneride-savedplaces7/sql on the savedplaces7/8 branches).
Tests: tests/t_sp9.py (new, 7 scenarios incl. VERIFIED3 badge survives the merge) and tests/t_sp8.py (regression, 17 scenarios). Run: ROOT=<repo worktree with index.html and git main> CACHE=<dir> OVER=<dir with candidate files> python3 t_sp9.py
