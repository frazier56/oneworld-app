# Onboarding v8 (from released main e03a5062; v7 plus Max's four v7 findings)

NO migrations. Same split as v7 (Advertise = guidance screen that hands off to the existing Post composer; Licenses = "Opening soon" card).

FIXED (Max hold on v7 2740a77a):
1. Advertise handoff: the resume marker is now written with away=1, so the guided setup no longer takes over /feed/post. The composer opens (also after reload); returning to /feed resumes Licenses.
2. Failed status reread: inside the cross-tab lock, an error or 503 on my_onboarding_status now returns a retry error. complete_my_onboarding, the identity write and the welcome email are NOT sent when status is unknown.
3. Stale tab: Finish (and the already-complete shortcut) never rewinds the shared resume marker. If the marker is already at intent or later, the tab jumps to it instead of writing Purpose.
4. OneRide claim and set-primary retry: state is read first (one_world_products held, profiles.signup_app). Held products are not claimed again and set_primary is skipped when it already matches. If the read fails, the old behaviour runs (both RPCs are idempotent on the server).

Tests: /tmp/v8w/t_v8.py (H handoff, I status 503, J stale tab, K claim retry, K2 read failure; EN and es-CO) fail on v7 and pass on v8.
