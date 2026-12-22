#!/bin/bash
# order test: MED5 with MED4 and PROF1, three orders
P5=/home/claude/med5/patch/med5_patch.py;P4=/home/claude/med4/patch/med4_patch.py;P1=/home/claude/prof1/patch/prof1_patch.py;k=0
for o in "$P5 $P4 $P1" "$P4 $P1 $P5" "$P1 $P5 $P4"; do k=$((k+1));d=/tmp/mixo$k;mkdir -p $d;(cd /home/claude/med5/app;git archive HEAD | tar x -C $d);for p in $o; do echo "$(basename $p): $(python3 -I $p $d 2>&1 | tail -1 | cut -c1-220)"; done;node --check --input-type=module < $d/index-WguBc3sX.js && md5sum $d/index-WguBc3sX.js;done
