# Onboarding v7 (from released main 93323d41; reuses v6 pieces that Max passed)

After three holds (v4, v5, v6), v7 splits out the two bespoke write paths and ships the rest. NO migrations.

KEPT from v6: step order (connect socials, media up to 12, Advertise, Licenses, finish), finish pop-up "Where do you want to go now?" with profile as I see it and as the public sees it (land on the real Profile), dynamic app action buttons, cross-tab Web Lock helper.

SPLIT OUT (not in v7):
1. Bespoke ad-publish code path (upload, parent insert, items, find/commit, pending state). Advertise is now a guidance screen (treat it like a real Meta ad but free; best video; true ad; location and type of business or profession required and shown, price optional in the composer). Button saves the location, saves the resume step (Licenses), and opens the EXISTING Post composer at /feed/post?mode=video. Skip goes to Licenses.
2. Credentials save path (form, photo, upsert). Licenses is the existing "Opening soon" card with Continue. No table, no read, no write.

Known limit: the existing composer has no prefill for category or price (only ?mode=). So the guidance screen shows and requires location and type; the composer caption is typed by the member. A prefill would need a change to the Post chunk (not in this release).

FIXED: Max's two-tab finding. Inside the cross-tab lock the code re-reads onboarding status. If already complete it skips complete_my_onboarding, identity-kinds write and the welcome email; the other tab just advances. Claim and set-primary run once per apps set across tabs (marker checked inside the lock, 10-minute life, set only on success). A lost-ack retry no longer sends a second complete (the v6 code did; found by test B).
Trade-off: if the first complete committed but its reply was lost, the welcome email is not sent on retry (at most once, never twice).

PARKED as future work (files stay on branch candidate/onboarding-v6-20261214, not applied): migration_professional_credentials.sql, migration_media_posts_upload_unique.sql, profession row-version migration (waits for Lee's plain yes).
