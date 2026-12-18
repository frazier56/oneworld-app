VERIFIED3 candidate (Lee 18 Dec 2026): one badge "Verified" = current approved ID AND verified car, gate-independent.
Server (NOT applied): server/20261218_oneride_verified3.sql + rollback. New functions ride_driver_verified_v3(uuid[]) and ride_participant_verified_v3(uuid); ride_public_drivers().verified stays the vehicle flag (Passport Car check).
Client: OwVerBadge-v3 (badge + owV3Merge), Drivers-Ver3 (Drivers screen, from live Drivers-Sel1), Drivers-Ver3q (request screen's own passport, from Drivers-X7MwtNd1: keeps Choose/Chosen), Request-Ver3 (from Request-Pickup1), RideDetail-Ver3 (from RideDetail-yt9xqN7N-p2).
Host index-WguBc3sX.js repoints: Drivers-Sel1->Drivers-Ver3 (x2), Request-Pickup1->Request-Ver3 (x2), RideDetail-yt9xqN7N-p2->RideDetail-Ver3 (x2) and the build stamp.
Tests: tests/t_v3a.py (ride detail), t_v3b.py (directory, passport, Select), t_v3c.py (request screen); serve3.py serves the overlay over a git clone; h.py is the mock backend.
