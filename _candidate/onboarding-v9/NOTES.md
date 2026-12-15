# Onboarding v9 (from released main e03a5062; v8 plus Max's five v8 findings, approach changed)

NO migrations. Same split as v7/v8 (Advertise = guidance screen that hands off to the existing Post composer; Licenses = "Opening soon" card).

APPROACH CHANGE (5th hold): the whole wait-then-proceed race class is removed instead of patching timings.
1. Finish never waits-then-proceeds. The completion lock is now TRY-ONLY: Web Lock with ifAvailable, or a localStorage lease with a 3 s heartbeat (15 s expiry) when Web Locks are missing. If another live tab holds it, this tab shows "Finishing in your other tab. This page will continue by itself." (Terminando en su otra pestaña...) and polls my_onboarding_status every 1.5 s. It advances only when the server says is_complete. It never sends complete_my_onboarding or welcome-email while a live tab holds the lock. Takeover happens only when the lock is free (owner closed or lease expired) AND a fresh status read inside the lock says incomplete.
2. A 200 with an empty or unusable status body is UNKNOWN, exactly like a 503: retry message, no completion, no welcome.
3. Advertise reads the city fresh from the server profile on entry and shows/uses it unless the member has typed in that field since. A stale tab's local draft can no longer reach Advertise or the profile.

KEPT from v8: direct Advertise handoff (away marker), reload on composer, Licenses, Finish pop-up, Connect, Back, never-rewind marker, OneRide claim and set-primary dedup.
