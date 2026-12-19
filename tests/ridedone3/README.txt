RIDEDONE3. Fix for Max HOLD on RIDEDONE2 717aad2c.
run_new_cases.log: 132/134 in that run; the two midflight failures were a test-timing flaw (10.5 s location timeout vs 12 s stale detection), fixed in t_rd3.py and re-run 4/4.
run_ridedone2_regression.log: full RIDEDONE2 suite on this tree, 138/138 (includes same-build EN/es-CO stamp smoke).
Negative control: the same new cases against RIDEDONE2 RideDetail-Done2.js fail (denied-gap ride_mark sent, Start sent while stale).
Final reapply on main ee91f698 (CarFlow9): spot re-run 20/20 RD2 subset incl. same-build en/es stamp, plus deny-gap 28/28.
