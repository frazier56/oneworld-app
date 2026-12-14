# Profession categories v8 (candidate, not released)

Fixes MAX-20261214-PROFESSION-V7-71F70AF9-EXACT-HASH-HOLD (category consistent with title across devices; partial save is stated; recovery from a fresh device).
Parent: production main 36da463f (Founder v5). Entry carries v7 (incl. v6) changes merged onto it with `git merge-file`, 0 conflicts.

Server marker (FILE ONLY, not applied): `../../migration_profession_categories_v8_server_marker.sql`, run after the base migration.
- profiles.profession_category_manual / profession_category_stale + a BEFORE UPDATE trigger: a title change that does not touch the category (and the category is not a manual choice) marks it stale; any writer of job_title gets this.
Client: reads the two flags (falls back to the v7 local-record path if the columns do not exist), treats stale as "re-infer from title and write on Save", writes manual/stale with the category, and says so when the category could not be confirmed.

Run (needs Postgres 16 + node + playwright): create DBs t8 (stub.sql + base migration + v8 migration), t8l (stub + base only), t8n (stub only); `node v8.test.mjs`; start `node bridge.mjs` then `python3 shot_v8.py` (bundle entry_v8.js with esbuild, snippet.txt = ../../client_snippet.js).
Results from this build are in results/.
