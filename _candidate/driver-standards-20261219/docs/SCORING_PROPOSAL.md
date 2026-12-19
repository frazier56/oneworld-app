# Driver standards: scoring proposal (NOT implemented; Lee's product decision)
Data now collected (flag off, SQL not applied): per ride, rider rates clean, temperature, driving, conversation (1-5).
Proposal for Lee:
1. Show the driver's 30-day average per category on the driver profile (no score change).
2. Use clean + driving averages as a small, capped input to the driver's ride credibility only after 20 rated rides.
3. Strike rule already in the SQL: 3 clean ratings of 2 or lower in 30 days sends one warning per 30 days. Suspension after 2 warnings in 90 days is a policy choice, not built.
No OneScore algorithm or Arena belt change is made or implied.
## Not built in this candidate
Rider comfort picker at request time (SQL + RPC exist), the post-ride review screen calling ride_trip_review_submit, driver-side display of the rider's comfort choices.
## Rebase note
Chunk is Vehicle-Car10-std2.js on main b505b551. CarFlow12 swaps the host to Vehicle-Car11.js, so merge order matters: re-apply the 4-hunk patch to Car11 after CarFlow12 ships.
