# Profession v17 (fifth-hold fix, structural)
Hold: v16 adopted a late combined version read when only the TITLE matched, so a category-only newer save let the older page adopt version 2 and overwrite at 3 and 4.
Fix: the version and the form baseline come from ONE read. A late read is adopted only if the member has not edited ANY field since the form loaded (edit counter) AND the stored title still equals the title the form loaded. Otherwise the page is stale: every save is refused whole with the newer-save message (EN/ES). Normal load and retry kept; transient read errors retried twice.
Known edge (safe side): a member who edits before the initial version read returns is told to reload even if nobody else saved.
Migration file unchanged from v16 (NOT applied).
Run: DB=t15a DB2=t11 SNIP=s17.js ENTRY=<entry> node v17.test.mjs (needs real Postgres, see v16 README). Mutants: mut17.py (5/8 killed; 3 survivors are defence-in-depth, see relay).
