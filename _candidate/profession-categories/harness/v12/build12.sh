#!/bin/bash
cd /tmp/p11 && python3 v12/mk_snip12.py client_snippet_v11.js w12/client_snippet.js && python3 v12/mk_entry12.py client_snippet_v11.js w12/client_snippet.js entry_v11.js w12/entry_v12.js && node --check w12/entry_v12.js && echo built
