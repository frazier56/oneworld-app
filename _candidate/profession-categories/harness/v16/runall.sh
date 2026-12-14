#!/bin/bash
# paths assume the working dir /tmp/v16w (snip_v15/16, entry_v15/16, t -> harness/v16/t, h -> harness/v16/h, hx/hx15 built with t/build16.sh); Postgres chain DBs t15a (v10+v11+v12), t15b (v10+v12), t11 (v10+v11)
export PGPORT=55489; cd /tmp/v16w/t; R=/tmp/v16w/res
# 1. hostile first: must FAIL on v15 (init-read case), PASS on v16
DB=t15a ONLY=hostile EXPECT_FAIL=1 SNIP=/tmp/v16w/snip_v15.js ENTRY=/tmp/v16w/entry_v15.js node v16.test.mjs > $R/hostile_on_v15.log 2>&1
DB=t15a ONLY=hostile SNIP=/tmp/v16w/snip_v16.js ENTRY=/tmp/v16w/entry_v16.js node v16.test.mjs > $R/hostile_on_v16.log 2>&1
# 2. full suites
DB=t15a DB2=t11 SNIP=/tmp/v16w/snip_v16.js ENTRY=/tmp/v16w/entry_v16.js node v16.test.mjs > $R/v16_test_t15a.log 2>&1
DB=t15b DB2=t10 SNIP=/tmp/v16w/snip_v16.js ENTRY=/tmp/v16w/entry_v16.js node v16.test.mjs > $R/v16_test_t15b.log 2>&1
DB=t15a node model16.mjs > $R/model16_t15a.log 2>&1
DB=t15b node model16.mjs > $R/model16_t15b.log 2>&1
DB=t11 EXPECT_FAIL=1 node model16.mjs > $R/model16_t11_expect_fail.log 2>&1
# 3. real Chrome 390px (bridge on 56226: ROOT=/tmp/v16w/hx15 for v15, /tmp/v16w/hx for v16; BDB=t15c): python3 shothostile16.py ; python3 shot16.py ; python3 shotclock16.py
# 4. mutants: python3 mut16.py (run alone)
