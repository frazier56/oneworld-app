#!/bin/sh
# Reproduce the token-level 3-way merge of the Request chunk (base = production main).
# Usage: merge_request.sh <repo-root> <polish6-ref> <search5-ref> <saved-ref> <out-file>
set -e
R=$1; W=$(mktemp -d); T="$(dirname "$0")/tok.py"
git -C $R show origin/main:Request-OWloc1Ab.js > $W/B; git -C $R show $2:Request--VWOglSH.js > $W/P
git -C $R show $3:Request-yV5-Lp3Kd9.js > $W/S; git -C $R show $4:Request-OWsp4W80Q2in.js > $W/SP
for k in B P S SP; do python3 $T t $W/$k $W/$k.t; done
cp $W/P.t $W/c.t; git merge-file $W/c.t $W/B.t $W/S.t; git merge-file $W/c.t $W/B.t $W/SP.t
python3 $T j $W/c.t $5
