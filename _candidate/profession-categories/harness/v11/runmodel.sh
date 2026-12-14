#!/bin/bash
# usage: runmodel.sh <db>   (db = t11: v10+v11 server; t10: v10 server)
DB=${1:-t11}; cd /tmp/p11/t; export PGPORT=55489 SNIP=/tmp/p11/w/client_snippet.js ENTRY=/tmp/p11/w/entry_v11.js MDB=$DB
KIND=ss node model.mjs > /tmp/p11/res/model_v11_${DB}_ss.log 2>&1
KIND=sg node model.mjs > /tmp/p11/res/model_v11_${DB}_sg.log 2>&1
KIND=gg ONLY=0,1,2,3,5 node model.mjs > /tmp/p11/res/model_v11_${DB}_gg.log 2>&1
