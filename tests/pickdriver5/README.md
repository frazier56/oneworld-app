# PICKDRIVER-WEB5 tests
- independent-race.cjs / independent-expiry.cjs / independent-read.cjs <store>: Max's independent checks (race must exit 0 on pdm5, exit 1 on pdm4).
- store5.cjs <store>: 31 hostile store cases S1-S13 (fail on pdm4, pass on pdm5). store4.cjs from WEB4 is the 51-case replay.
- fuzz5.cjs <store> [seeds]: seeded randomized interleaving (2 tabs, delayed/lost/refused create+receipt, resolves, time jumps). Invariants: I1 at most one committed ride per intent; I2 no committed ride is lost (surfaced or still bound); no hang.
  Fidelity assumptions (server contract, see handoff): create is idempotent per (rider, op) INCLUDING definite refusals; one form per intent (same intent not submitted from two tabs at once).
  Result: pdm4 79/20000 violating, pdm5 0/20000.
- web5.py (W01-W20 browser), run5.py (M/R/D/B/V), t_cf10 (MyCar) as in the handoff.
