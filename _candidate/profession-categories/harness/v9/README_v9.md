# Profession category v9 — manual intent is persisted, never inferred away

Parent: candidate/profession-v8-20261214 f046d4f9 (child of production 36da463f). Fixes Max's two v8 HOLDs.

Rule: a category the member chose is stored as manual and no later title edit, partial save, fresh device or read failure may replace it.

1. Backfill (migration, one time, guarded): an existing row whose stored category is not null, not "other", not stale, and differs from what the title infers is a member choice -> manual=true. SQL inference is generated from the client's own keyword table (gen_sql_infer.mjs) and tested equal to owPCMatch on 2500 strings. Documented limit: a hand-picked category that happens to equal the inference is indistinguishable and stays auto.
2. Any explicit selection (including one equal to the inference) writes manual=true. Explicit clear writes manual blank.
3. Category writes always carry manual+stale (never omitted while the marker read is pending). If the columns are missing, one retry without them, cached for the session.
4. A manual category is applied even when it equals the title inference, so a title-only edit does not rewrite it. Save re-reads the marker right before writing, so a stale second device cannot overwrite another device's explicit choice. Save callbacks clear the pending flags after a successful write.
5. Blank categories: the trigger marks them stale on a title change; clients re-infer on open and Save repairs.
6. Guided About shows the localized partial-save message once when the category read is unconfirmed; second Continue proceeds; editing the title re-arms it.

Server change is a migration FILE only (not applied): migration_profession_categories_v9_manual_intent.sql, idempotent, runs on top of v8.
Results are in res/. Run: setup_db.sh, then v9.test.mjs, sweep.mjs, parity.test.mjs, drift.test.mjs (env SNIP, ENTRY, DB, PGPORT), shot_v9.py for the browser run.
