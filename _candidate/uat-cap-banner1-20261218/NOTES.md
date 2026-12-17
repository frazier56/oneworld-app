# UAT cap + banner candidate (build 20261218073000-uatcap1), base main ca43d76b
Spec A: 2h/day active cap, day = America/Bogota, counted from the tester's own uat_sessions (RLS: tester_id = auth.uid()) plus the live shift; shows "Today: h:mm of 2:00", notice at 1:45, auto-ends shift at 2:00 (calls uat_end_shift), start refused at cap with EN/es-CO message. No schema change. Admin override NOT built (needs schema). Server enforcement is a PROPOSAL file only. A shift that spans Bogota midnight counts toward the day it started.
Spec B: guest banner (component mL in index) returns null on /uat route only.
Changed files: index-WguBc3sX.js (in place, build id + chunk names + banner route check), app-version.json, new clock-cPXr-wyO.js, UatPortal-deeBxvhb.js, UatBar-G9T_GqJK.js. Old chunks kept.
Tests: clock.cap.test.mjs 12/12 (node, stub backend); banner.browser.py real Chromium 8 combos (320/390, en-US/es-CO, light/dark): banner hidden on /uat 8/8, still shown on /rentals 8/8, no overflow.
NOT tested: signed-in portal card rendering in a real browser (needs a tester session), real uat_beat2 timing, 360 width.
Release order: client only. Server cap proposal separate, needs Lee.
