#!/bin/sh
# Packaging gate: the id baked into the host updater must equal the manifest id, and every chunk reference must exist.
set -e
cd "$(dirname "$0")/../.."
IDX=index-WguBc3sX.js
M=$(sed -n 's/.*"buildId":"\([^"]*\)".*/\1/p' app-version.json)
H=$(grep -o 'const u2="[^"]*"' $IDX | sed 's/const u2="\(.*\)"/\1/')
[ -n "$M" ] && [ "$M" = "$H" ] || { echo "FAIL build id: manifest=$M host=$H"; exit 1; }
[ "$(grep -o 'const u2="' $IDX | wc -l)" = "1" ] || { echo "FAIL: u2 defined more than once"; exit 1; }
miss=0
for f in Request--VWOglSH.js RideDetail-gl60ayuv.js Drivers-h6iRycSE.js RideMoney-T1SQ7lda.js MyEvents-wf6ayqMF.js; do
  [ -e "$f" ] || { echo "FAIL missing $f"; miss=1; }
  grep -o '\./[A-Za-z0-9_-]*-[A-Za-z0-9_-]\{8\}\.js' "$f" | sort -u | while read r; do [ -e "${r#./}" ] || echo "FAIL $f -> $r missing"; done | grep FAIL && miss=1 || true
done
[ $miss = 0 ] || exit 1
echo "OK build id $M matches manifest; chunk references resolve"
