#!/bin/bash
export PGPORT=55489; cd /tmp/v15w/t
DB=t15a DB2=t11 SNIP=/tmp/v15w/snip_v15.js ENTRY=/tmp/v15w/entry_v15.js node v15.test.mjs > /tmp/v15w/res/v15_test_t15a.log 2>&1
DB=t15b DB2=t10 SNIP=/tmp/v15w/snip_v15.js ENTRY=/tmp/v15w/entry_v15.js node v15.test.mjs > /tmp/v15w/res/v15_test_t15b.log 2>&1
DB=t15a node model15.mjs > /tmp/v15w/res/model15_t15a.log 2>&1
DB=t15b node model15.mjs > /tmp/v15w/res/model15_t15b.log 2>&1
DB=t11 EXPECT_FAIL=1 node model15.mjs > /tmp/v15w/res/model15_t11_expect_fail.log 2>&1
V14=1 EXPECT_FAIL=1 DB=t12 SNIP=/tmp/v15w/snip_v14.js ENTRY=/tmp/v15w/entry_v14.js ONLY=clock node v15.test.mjs > /tmp/v15w/res/clock_on_v14_expect_fail.log 2>&1
echo done > /tmp/v15w/res/runall.done
