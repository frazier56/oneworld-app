# MAP1 candidate: Mapbox first on "Drivers near you", OpenStreetMap as the quiet fallback
Not released. Base ab1b6913. Build id not bumped. No server change.
Apply: `python3 -I patch/map1_patch.py <app-root> [--check]` (writes only if every edit matches).
Key: `OW_MB_KEY` in PickDriverMap-map1.js (patch/map1_tiles.js). While it is PK_PLACEHOLDER the map is exactly today's.
Any failed or stuck (10 s) Mapbox tile switches the whole map to OpenStreetMap: 30 minutes the first time, 6 hours after that.
Style mapbox/outdoors-v12 (green parks and woods), 512 @2x webp. Dark = the same tiles through today's dark filter.
Test: `APPD=<app> SHOTS=<folder>/ python3 t/t_map.py [same ok fail pan slow shots]` (mocked tiles; pictures in shots/ are drawn stand-ins, not the real map).
The Mapbox logo comes from mapbox-gl 1.13.3 (BSD).
