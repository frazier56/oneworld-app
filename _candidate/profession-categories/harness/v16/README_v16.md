# Profession v16 (candidate): the page CARRIES the version, never fetches it at save time

Max held v15: the save fetched profession_row_version at SAVE time. If that read was delayed past another device's newer save, it returned the newer version and the older save committed on top of it, then showed Saved.
v16 changes the approach (4th hold, so not another patch on the same idea):
- The expected version is captured ONCE, from the same read that loads the category after the form loads (owPCInit), or from the member's own last accepted write (each write returns the new version; carried in owPCs.cv).
- A save sends the carried version. It never reads a fresh one. If the version is not known yet the save waits (max 12 s) for the load read; if it is still unknown, nothing is written and the existing save-failed message shows.
- A late load read may only fill the version if none is known yet. It is DISCARDED if a version is already carried (an own save confirmed one). It is also discarded when the stored title differs from the title the form was loaded with: the form is then older than the stored profile, the page is marked stale (owPCs.sx) and any save is refused as a whole with the existing newer-save message (EN and Colombian ES, standalone and guided). Nothing is written.
- Server side unchanged from v15: stale expected version is ignored whole by the trigger, nonce shows the member's write was not applied. Migration is a FILE ONLY, not applied.
- If the load read itself failed, a save re-runs that same load read once (still checked against the loaded title) before giving up; this is the only read a save can trigger.
- Known edge: if the server applied an own write but the response was lost, the next tap carries a stale version and shows the newer-save message; reload fixes it.

Tests (hostile first): `t/v16.test.mjs` ONLY=hostile (initRead case, title PATCH held, category PATCH held, EN+ES, standalone+guided) must FAIL on v15 (initRead) and PASS on v16. `t/shothostile16.py` is the same in real Chrome 390px (light/dark).
