# returnlayout1 (20261218093000-returnlayout1) on production ca43d76b

Lee 17 Dec 2:26 a.m. ET (screenshot of live form): return-trip toggle first; No shows nothing else; Yes shows pickup date+time then return date+time; hour:minute:AM/PM on one row.

READING OF BEHAVIOR (state this to Lee): in earlier builds the toggle sat above Date/Time and Date/Time were always shown. Lee's words ask that No hides pickup date and time. So No = one-way ride picked up AS SOON AS POSSIBLE: the app submits p_pickup_at = now rounded up to the next 5 minutes (+2 min), kept at least 60 s ahead of now by a 15 s refresh, and the confirm line says As soon as possible / Lo antes posible. Server accepts p_pickup_at from now-5 min to now+60 days (SOURCE/20261214a_oneride_car_classes_v7.sql line 57). Yes = scheduled pickup date+time and return date+time exactly as before. Return-leg form (after sending a return trip) unchanged: Date + Time, no toggle.

Only the Request chunk content changes (new name), index references it, build id in index == app-version.json. PriceStepper, RideDetail, shared index time picker untouched (one-row layout is scoped CSS around the shared picker). No payout, RLS, schema, passport, fee change.

Tests (real Chromium, serve of the built files, synthetic session, stubbed data calls): layout.py 168/168 (320/360/390 x en-US/es-CO x light/dark: toggle present, No hides pickup+return fields, no Pickup date label in No, Yes shows both, order toggle<pickup<return, pickup time one row, return time one row, no sideways overflow, AM/PM taps leave position unchanged and hour stays 08, back to No hides, no page errors). jump.py: JS clicks, scroll and button position unchanged. err.py: no stale time error text in No or Yes.
NOT RUN: end-to-end submit (Google Places suggestions not reachable here), real routes/prices, waiting-block with real Directions, real phone.
