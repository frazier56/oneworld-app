# MEDIATAP3 (candidate, not released)
Base: live main 52634786 (Payout 3). Chain: apply_mediatap.py -> apply_mediatap2.py -> apply_mediatap3.py (reproduces index-WguBc3sX.js and app-version.json byte for byte from main).
Build id 20261218380000-mediatap3 (embedded u2 == manifest, asserted in the script).

Fixes Max's MAX-20261217-MEDIATAP2-8D4B2BF8-HOLD:
- BLOCK 1: Comments add/delete errors render inside the Comments sheet as a live alert (data-ow=comments-status, role=alert) above the composer. Draft and failed row stay; cleared on next action, on retry success and when the sheet closes. Post-level caption/Delete/Archive feedback stays in the outer viewer toast.
- BLOCK 2: nested Comments sheet owns focus. It takes initial focus, traps Tab/Shift+Tab itself, the outer layer is made inert while open (outer Tab trap and shortcuts suspended), Escape/X/backdrop close return focus to the Comments trigger.
- BLOCK 2b: photo Left/Right skip editable targets (input, textarea, select, contenteditable, role=textbox), IME composition (isComposing / keyCode 229), already-consumed (defaultPrevented) keys and modifier chords; non-editor arrows still navigate.
No database change. Nothing else changed from MEDIATAP2.

Tests (real Chromium, mocked backend with media_comments, Playwright): tests/t3.py (new: c1 comment errors, f2 nested focus, a2 arrows), tests/t3b.py (archive/restore vs public listing, cold/warm update on /, /feed, /profile), tests/t2r.py (MEDIATAP2 suite rerun: chips, whole photo, overlays, focus, errors, parity vs live main, public, hold). Logs in tests/results; tap2 baseline failures in tests/results_tap2_baseline.
