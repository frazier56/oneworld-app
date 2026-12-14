# profession v10 — the server owns the category rule
Child of v9 5d97a604. Migration is a FILE ONLY (not applied). Run order: base, v8, v9, then migration_profession_categories_v10_server_owned.sql.
Server (guard trigger, before update, sees the latest committed row = compare-and-set in one statement):
 P  automatic write (manual=false) on a manual row (category or explicit blank) is a no-op; explicit 'other' is the one accepted demotion.
 T  automatic write carries profession_category_title; if the row title differs the write is discarded (stale/category unchanged). Token is cleared, null at rest.
 B  explicit blank = null + manual true, never stale, never filled. Stale non-manual rows (incl. originally-null) still recover.
Client: read tokens (a read older than the last confirmed write answers LATE and is dropped), read-back hydration after every write, manual blank remembered, Pre-seen manual value is not re-written, title token sent with degrade to the v9 write (then legacy) on missing columns.
Tests (scratch Postgres 16, real grants+trigger): v10.test (70, all v6-v9 regressions), holds.test (85: Max v9 holds, A/B overlap at 4 points, blank across fresh sessions, late read, raw SQL rules, real row-lock waits), model.mjs (all interleavings), sweep, parity, drift, mut10.py (16 mutants), shot_v10.py (real Chrome 390px, EN+co, light+dark, 132 checks; needs esbuild bundle: gen.py + esbuild harness.jsx).
Results: res/. Against v9 the same holds/model fail (holds 26/71 pass, model 1230 violations of 3912).
