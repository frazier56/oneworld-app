# CarFlow12 results (supersedes 8703b7a2)
Base: origin/main b505b551 (MYCAR3b). Build 20261219123445-carflow12. Candidate only; server SQL unapplied; no release.
- Browser hostile suite 390px: 150/150 (logs/run390b.log)
- Browser hostile suite 320px: 150/150 (logs/run320b.log)
- Both include EN + es-CO, light/dark, legacy-server mixed-client cases. Earlier flakes (CPU contention, stale es selector) fixed/rerun in isolation.
- Server SQL on own PG16: 40/40 incl. rollback + re-apply. Legacy control: 3/3 bad behaviours reproduced (stale edit overwrite, retry double-bump, request for car A lands on car B).
- Parity vs live main (EN/es x light/dark x 320/390 x pending/none): 92/96 raw; 4 flagged all re-checked with pdiff.py: page text identical (banner timing noise). logs/parity3.log
- Host == main modulo 2x Vehicle-Car10.js -> Vehicle-Car11.js + build id. Car10/History/Home/OwCarKit byte-identical to main.
Limits: own harnesses, mocked backend, desktop Chromium only, no real device/network, no hosted DB. Original MYCAR3 80-check harness unavailable; parity harness substituted. Reasons are whitespace-collapsed.
Deploy order: migration first, then client; needs Max PASS + Lee approval.
