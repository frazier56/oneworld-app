# Profession v14: the server decides write order (save tokens)
Why: v13 tried to order writes on the client with a queue. A client can never stop an older write that the server already received and completes later (Done -> /yourworld -> reopen is a new document, module state is gone). v14 moves the rule to the server and deletes the client queue.

Server (migration_profession_categories_v12_save_order_guard.sql, FILE ONLY, NOT APPLIED, v10 and v11 files byte-identical):
- new column profiles.profession_save_token bigint (select and update grants for authenticated, class 8; sync_public_column_grants does not cover profiles).
- the existing guard trigger first compares tokens: a write whose token is older than the stored one is ignored as a whole (returns the unchanged row; the statement still succeeds so the client can read the newer token = "superseded"). Equal or newer tokens apply and store; tokenless writes apply and leave the token alone. v10/v11 rules P, T, B, A unchanged.
Client (entry + client_snippet.js):
- owPCBeg makes one token per save: Date.now()*1000, never below the persisted max (localStorage ow-pc-tok) or the last token of this page, so it is monotonic across tabs, pages, reloads. Every write of the save carries it: initial title/profile PATCH (standalone and guided About) and the category PATCH.
- owPCUpd = update + select(id, token); a returned token newer than ours means superseded: no Saved, no callbacks, message "A newer save ... already stored" (EN/ES). Read-back also checks it.
- a 503 or any failed write never says Saved and never calls a success callback.
- if the server has no token column (migration not applied) the write retries without the token and the editor behaves as v12.
- Done waits (owPCWait, up to 12 s, owPCcfg.wd) for an unsettled save, then leaves. The server guard makes leaving safe.
- removed: module-level queue, replay, owPCAcq/owPCRec/owPCReplay.
Tests (this folder): t/v14.test.mjs (real extracted handlers over real Postgres; Max repro at 1.65 s and 6.19 s, standalone and guided, EN and CO, three hold points: initial PATCH, category PATCH, read-back; 503; token monotonicity; Done wait; server without column), t/model14.mjs (every order of two saves incl. navigation boundary), mut14.py (mutants), h/shot14.py (real Chrome 390px, real navigation, EN/CO, light/dark), res/.

Results (res/): v14_test_t12.log 149/149 (v10+v11+v12), v14_test_t12b.log 149/149 (v10+v12), model14 28 orderings 0 violations on both; on the v10+v11 server without v12 the Max repros FAIL (84 failing checks, 15 of 27 orderings violate), so the tests detect the bug. Mutants 18/19 caught; the survivor (Done button bypasses wait) is caught by the entry string guard in gen14.py and by Chrome D1. Chrome 390px real navigation, EN/CO, light/dark: 72/72 (chrome_v14.log, shots/). Equivalent: none left.
