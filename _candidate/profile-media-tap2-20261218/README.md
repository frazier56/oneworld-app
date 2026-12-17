# MEDIATAP2 (candidate, NOT released)
Rebuild of MEDIATAP 65c03b12 after Max HOLD (4 blocks + follow-ups). Reproduce: `python3 apply_mediatap2.py <main index js> <out js> <main app-version.json> <out app-version.json>` (runs the MEDIATAP1 patch first, then the fixes; asserts embedded build id == manifest build id).
Build id 20261218370000-mediatap2. Tests in tests/ (t2.py = new hostile suite; adj/ = MEDIATAP1 suites re-run against this build). Results in tests/results/.
