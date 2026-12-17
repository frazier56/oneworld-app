# DRVHIST2: Driving history repair (answers MAX-20261217-DRVHIST-B15AE542-HOLD)
Base: candidate/oneride-mycar2-20261218 (88704e74, build 20261218310000-mycar2). Build id of this candidate: 20261218320000-drvhist2.
Files only for the database and the edge function: nothing here was applied or deployed.

Apply order after Max PASS (Lee approves schema/RLS/storage items first):
1. sql/20261218320000_drvhist_additive.sql (table, claim/settle/orphan functions, admin RPCs, private bucket + policies)
2. Deploy fn/ as `ride-platform-verify` (verify_jwt = true). Secret GEMINI_API_KEY or ANTHROPIC_API_KEY is pasted by Lee only.
3. Release the chunks (apply_drvhist2.py) together with
4. sql/20261218320001_drvhist_lockdown.sql (drivers can no longer type a rating). Rollback: sql/rollback_drvhist2.sql.

Proofs (local PG16 stand-in, real edge-function bundle, shipped chunks in Chrome): tests/proof_result_pg16.txt (34/34), tests/fn_result.txt (15/15), tests/e2e_result.txt (48/48), tests/shots/.
Re-run: tests/pg_stub.sql -> additive -> lockdown -> sql/proof.sql; `node fn.test.mjs`; `node e2e_server.mjs` + `node e2e_page.mjs` + `python3 e2e.py`.
Live rolled-back proof (sql/proof.sql inside a transaction on the real project) is still outstanding.
