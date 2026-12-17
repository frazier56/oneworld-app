#!/bin/sh
# Packaging gate for the combined ride candidate: host id == manifest id, one u2, every chunk reference resolves.
set -e
cd "$(dirname "$0")/../.."
IDX=index-WguBc3sX.js
M=$(sed -n 's/.*"buildId":"\([^"]*\)".*/\1/p' app-version.json)
H=$(grep -o 'const u2="[^"]*"' $IDX | sed 's/const u2="\(.*\)"/\1/')
[ -n "$M" ] && [ "$M" = "$H" ] || { echo "FAIL build id: manifest=$M host=$H"; exit 1; }
[ "$(grep -o 'const u2="' $IDX | wc -l)" = "1" ] || { echo "FAIL: u2 defined more than once"; exit 1; }
miss=0
for f in $(grep -oE 'Request-Rc[A-Za-z0-9_-]+\.js' $IDX | sort -u) SavedPlaces-*.js SavedPlacesCore-*.js RideDetail-gl60ayuv.js Drivers-h6iRycSE.js RideMoney-T1SQ7lda.js MyEvents-wf6ayqMF.js PriceStepper-3i8ksXpa.js PlacesAny-V5_Qm7Rt2.js; do
  [ -e "$f" ] || { echo "FAIL missing $f"; miss=1; continue; }
  for r in $(grep -oE '"\./[A-Za-z0-9_.-]+\.(js|css)"' "$f" | tr -d '"' | sort -u); do [ -e "${r#./}" ] || { echo "FAIL $f -> $r missing"; miss=1; }; done
done
[ $miss = 0 ] || exit 1
echo "OK build id $M matches manifest; chunk references resolve"
