#!/bin/bash
# usage: build16.sh ENTRY SNIP OUTDIR
set -e; E=$1;S=$2;O=$3;mkdir -p $O
python3 /tmp/v16w/h/gen16.py $E $S /tmp/v16w/h/harness14.tpl.jsx $O/harness.jsx
cp /tmp/v16w/h/index.html $O/index.html
NODE_PATH=/tmp/p11/node/node_modules /tmp/p11/node/node_modules/.bin/esbuild $O/harness.jsx --bundle --outfile=$O/bundle.js --loader:.jsx=jsx --log-level=error
ls -la $O/bundle.js
