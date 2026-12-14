#!/bin/bash
cd /tmp/p10/t; export SNIP=/tmp/p10/w/client_snippet.js ENTRY=/tmp/p10/w/entry_v10.js MDB=t10mm
KIND=ss node model.mjs > /tmp/p10/res/model_v10_ss.log 2>&1
KIND=sg node model.mjs > /tmp/p10/res/model_v10_sg.log 2>&1
KIND=gg ONLY=0,1,2,4 node model.mjs > /tmp/p10/res/model_v10_gg.log 2>&1
