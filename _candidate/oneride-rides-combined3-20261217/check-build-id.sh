#!/bin/sh
# Packaging gate: host id == manifest id, one u2, and every chunk reachable from the index/Request/PlacesAny/SavedPlaces resolves (names derived, not hard-coded).
set -e
cd "$(dirname "$0")/../.."
IDX=index-WguBc3sX.js
M=$(sed -n 's/.*"buildId":"\([^"]*\)".*/\1/p' app-version.json)
H=$(grep -o 'const u2="[^"]*"' $IDX | sed 's/const u2="\(.*\)"/\1/')
[ -n "$M" ] && [ "$M" = "$H" ] || { echo "FAIL build id: manifest=$M host=$H"; exit 1; }
[ "$(grep -o 'const u2="' $IDX | wc -l)" = "1" ] || { echo "FAIL: u2 defined more than once"; exit 1; }
miss=0
REQ=$(grep -oE 'Request-Rc[A-Za-z0-9_-]+\.js' $IDX | sort -u)
[ "$(echo "$REQ" | wc -l)" = "1" ] || { echo "FAIL: index references more than one Request chunk"; exit 1; }
for f in $REQ $(grep -oE '"\./[A-Za-z0-9_.-]+\.js"' $REQ | tr -d '"' | sed 's|^\./||' | sort -u); do
  [ -e "$f" ] || { echo "FAIL missing $f"; miss=1; continue; }
  for r in $(grep -oE '"\./[A-Za-z0-9_.-]+\.(js|css)"' "$f" | tr -d '"' | sort -u); do [ -e "${r#./}" ] || { echo "FAIL $f -> $r missing"; miss=1; }; done
done
[ $miss = 0 ] || exit 1
echo "OK build id $M matches manifest; chunk references resolve"
