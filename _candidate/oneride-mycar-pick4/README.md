# MYCAR-PICK4 (18 Dec 2026) - built on main 153c192f (TILESFROST2 live content), build 20261218470000-oneridemycarpick4
Fixes Max's MYCAR-PICK3 a1a1b9e2 HOLD (1 blocker, 3 paths) and adds Lee's 2:23 a.m. My car / Driving history polish. Only the Vehicle chunk (NEW file; old Vehicle-ihaRQGFG.js RETAINED byte for byte), the host (chunk ref, build id, 2 dictionary key renames) and app-version.json change. Apply with `python3 apply_pick.py <repo>` onto the newest main.
## A. Max blocker (apply_pick.py)
- Dedicated model-validation generation `mg` (ref). It advances on a real context transition (ctxK effect re-run: Make/Model/Year/provenance change, hydration), on an explicit Model pick/Not-listed, and on a Model edit. It does NOT advance on Colour or other unrelated edits, or on same-Make reconfirmation.
- ONE reconciliation routine `recModel(R,x,gen)` called from the ctxK effect and from the owGate model step. Current definitive no-match clears only the carried Model whose Make provenance differs, and clears its acceptance; Make and unrelated fields kept; lookup failure keeps the draft; older replies are dropped as "stale".
- The form-wide `rv` check stays in owGate so a Colour edit during a pending Save cannot save a stale-closure value.
- Replayed Max's cases against held PICK3 (FAIL x3: pending-edit-colour, pending-reselect, pending-retry-503) and against PICK4 (PASS), EN and es-CO.
## B. Lee polish
- Instruction line moved to the top of the form (above Year); the Car type box now says "We pick this from your year, make and model." Order: instructions, Year, Make, Model, Color, Car type.
- "Colour" -> "Color" in the label and the photo-check message; the matching host dictionary keys renamed (translations kept). Other English "colour" strings (Home, HowScreen, allCopy, extraCopyBundle, AdminScreen) NOT touched: R12 Home bytes preserved; follow-up.
- Driving history: "Choose file" pill buttons (rounded, 44px, teal border, keyboard focus ring), file name shown, more space between step 1 and step 2.
- One package: Send now saves a changed "Driving since" date first, then sends both screenshots. Bad date stops with the message and sends nothing. Save date button kept. Client side only.
## Tests (tests/)
t_pick.py, t_pick2.py, t_pick3.py unchanged and green; t_pick4.py c1-c6 (Max's 4 cases, control, polish), t_pick4_dh.py d1 (Send includes date) d2 (bad date). ROOT=<built tree>.
## DB
sql/ NOT APPLIED: search RPCs + seed must be applied after Max passes and before release.
