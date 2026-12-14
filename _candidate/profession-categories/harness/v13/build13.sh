#!/bin/bash
# build v13 from the committed v12 entry and snippet: W=work dir holding snip12.js and entry_v12.js
W=${W:-/dev/shm/w13/w}; H=$(cd "$(dirname "$0")" && pwd)
cd $W && python3 $H/mk_snip13.py snip12.js client_snippet.js && python3 $H/mk_entry13.py snip12.js client_snippet.js entry_v12.js entry_v13.js && node --check entry_v13.js && echo built
