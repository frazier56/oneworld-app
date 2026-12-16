# Train D4: native background location (web side)
Based on D3 (32fc74ff). Build 20261217050000-traind4. `ROOT=/tmp/d4/ node build.js` rebuilds the ride chunk from git (names.json).
What it does: in the Android/iOS app WITH the BackgroundGeolocation plugin, the driver's ride location keeps publishing while the app is behind Waze or the screen is off. Everywhere else nothing changes.
Adds: native-only background disclosure paragraph on the share sheet (EN/CO), shown before the system prompt; one extra consent flag per driver (ow_ride_loc_bg_ok_v1:<driver>) so drivers who accepted only the old text are asked once.
Tests: `node test/bg.test.js <ride chunk>` 55/0 (mutation-checked: 3 mutants fail as expected). D2e `server_stop.test.js new <chunk>` 50/0.
Needs the D2f session epoch merged when rebased: the publish call there adds p_session; this change does not touch that call.
Native side (needs a new app release): native/ (plugin, config, strings, Info.plist, STEPS.md).
