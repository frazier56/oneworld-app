#!/bin/bash
# scratch layout /tmp/p11: client_snippet_v10.js + entry_v10.js are the v10 inputs; output w/client_snippet.js + w/entry_v11.js
cd /tmp/p11 && python3 v11/mk_snip11.py client_snippet_v10.js w/client_snippet.js && python3 v11/mk_entry11.py client_snippet_v10.js w/client_snippet.js entry_v10.js w/entry_v11.js && node --check w/entry_v11.js && echo built
