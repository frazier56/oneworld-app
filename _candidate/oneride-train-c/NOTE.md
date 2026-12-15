# OneRide train C (candidate, never released)
Supersedes train B only for the Vehicle chunk. Everything else is identical to B (and to 5d90de7a except Vehicle reverted in B).
Changes vs B: new chunk Vehicle-jDIkg_Yu.js; index-WguBc3sX.js edited in place (2 lazy refs + build ID); app-version.json (20261215233000-trainc).
Tests: vehtest.py (J0 core late rejected read, J1 Max journey 1, J2 Max journey 2, J3 unconfirmed status, J4 ordinary submit), EN + es-CO, 390 wide. 5d90de7a: J1,J2,J3 fail. C: 5/5 in EN and CO.
