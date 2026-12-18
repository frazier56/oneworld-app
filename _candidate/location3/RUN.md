Location3 tests (node 22, `npm i react@18 react-dom@18 jsdom` in a scratch dir):
  mkdir /tmp/h3 && cd /tmp/h3 && cp <repo>/_candidate/location3/{harness.mjs,test_loc3_hook.mjs} . && cp <repo>/_candidate/location3/stub-index.js index-DpAwH6VP.js && cp <repo>/SavedPlaces-Loc3.js <repo>/SavedPlacesCore-Loc3.js . && node test_loc3_hook.mjs
  node test_loc3_static.mjs   (run in repo root; checks Request-Loc3.js / Request-Pricing3.js gating anchors)
