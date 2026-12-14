#!/bin/bash
# usage: build18.sh ENTRY SNIP OUTDIR   (run from the harness/v18 directory)
set -e; E=$1;S=$2;O=$3;mkdir -p $O; D=$(dirname $(readlink -f $0))
python3 $D/gen18.py $E $S $D/harness18.tpl.jsx $O/harness.jsx
cp $D/index.html $O/index.html
NODE_PATH=/tmp/p11/node/node_modules /tmp/p11/node/node_modules/.bin/esbuild $O/harness.jsx --bundle --outfile=$O/bundle.js --loader:.jsx=jsx --log-level=error
ls -la $O/bundle.js
