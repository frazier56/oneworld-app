# Onboarding v6 (parent v5 895fe3ef)

Fixes Max's HOLD on v5 (MAX_TO_CLAUDE line 35174).

A. Two tabs, same pending ad: lookup + insert + items now run as ONE critical section under a Web Lock keyed by owner + first media URL. Fallback when Locks is missing: a localStorage mutex (20s stale, 45s cap). The lookup is always re-run after the lock is held; no cached parent id is trusted. Same lock on credentials save, per-item media create, claim/primary product, and complete_my_onboarding.
   DB guard (FILE ONLY, not applied): migration_media_posts_upload_unique.sql. Skips with a NOTICE if duplicates exist. Client treats a unique violation as "fetch the existing parent, finish items".

B. Photo state after reload: credentials form restored from a lost response shows the stored photo (thumbnail, Remove, Replace). Save sends exactly what is shown; Remove sends none. Ad pending card shows thumbnails of the saved media with a Replace button (blocked with a message if a parent already exists).

Files: index-DpAwH6VP.js, this file, migration_professional_credentials.sql (unchanged from v5, SHA-256 7ba475a5...862d), migration_media_posts_upload_unique.sql.
Known limit: a tab that still holds freshly attached files and finds no parent re-uploads (user attached new media). That is intended ("manual beats auto").
