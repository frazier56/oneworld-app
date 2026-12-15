# header-fix-20261214 (candidate, not released)

Defect (Lee screenshot, OneEvent > Create Event): sticky "Back / Create Event" bar floats over the Event Basics card, covers the label, text shows through.

Root cause (proven by A/B in browser): the create form's root wrapper is `min-h-screen relative overflow-x-hidden`. overflow-x:hidden forces overflow-y:auto, so the wrapper becomes the bar's scroll container. `position:sticky; top:var(--ow-head)` (76px) then pushes the bar 76px down from the wrapper top at scroll 0 (overlaps the card) and never sticks to the window (scrolls away). Setting overflow-x:clip on that wrapper in the live page made the bar stick at top 4. Second cause: bar background was 0.95 to 0.85 translucent, and the preview bars bg-primary/5 (5%).

Fix (one place, one chunk): `MyEvents-irX8REZz.js`: wrapper overflow-x-hidden -> overflow-x-clip; create bar background -> solid card color; both z-50 bars bg-primary/5 -> bg-card. Source equivalent in header-fix-source.patch (CreateEventForm.tsx, EventPreview.tsx). No shell/TopBar file touched, so no overlap with Max-owned files. Same pattern as ThreadScreen which already uses overflow-x-clip.

Not reproduced: double bottom edge under the TopBar pill (not visible in desktop Chrome at 390 or 375, light or dark). Likely real-device safe-area. Not fixed; needs a real-phone screenshot after release.
Not done: `os-vaia-sub-hide` has no listener anywhere (pill is not hidden on the create form). With the bar now in flow the pill is no longer crowded, so left as is.

Files changed outside _candidate: MyEvents-irX8REZz.js only. No migrations. No schema. No fees.
Base: main 93323d41.
