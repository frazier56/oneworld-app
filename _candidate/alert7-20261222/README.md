# ALERT7 (22 Dec 2026)
Base: main ab1b6913. Not released. Build id NOT bumped: bump it at release.
Site: `python3 patch/alert7_patch.py <app-root>` (single-match edits to index-WguBc3sX.js; copies 3 scripts and 4 sounds; nothing is written on a mismatch).
Database: sql/alert7.sql (additive), sql/alert7_rollback.sql. Proof on a private local Postgres 16: `bash tests/sql_proof.sh <empty dir>`. Not run on the live database (17.6).
Function: functions/ride-alert-push (index.ts + alert.ts), keep verify_jwt=false. Same secrets as today.
Android 1.3.5 (28): UNSIGNED. native/ holds OwSettingsPlugin.java and MainActivity.java; sounds/ow_*.ogg go to res/raw. No new permission.

## Order (any stop in between is safe)
1. sql/alert7.sql  2. ride-alert-push  3. site  4. sign and upload Android 1.3.5

## Behaviour to know
- Old floating card at /settings never appeared: that address is a 404. Settings lives at /rides/settings, /jobs/settings and so on.
- "Push notifications" off now also stops ride alerts sent to a closed app. All 79 saved rows have it on.
- Quiet hours (saved default 22:00 to 08:00, no screen to change them) hold non-ride alerts until morning. Ride alerts ignore them, as today.
- The saved limit of 3 a day is applied to "near you" suggestions only.
- Not pushed: connections, identity notices, group announcements posted as messages.
- Message alerts say who wrote, never the words.
- push_notification_queue is empty and nothing reads it; web-push-send has no caller found in the database. Both left alone.

## Please attack
Two members on one phone; admin "view as"; sign-out with no connection; the site released before the database; iPhone home-screen app (Safari must show every push, so a card and a notification can both appear).
