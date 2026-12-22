#!/usr/bin/env python3
"""MAP1: Mapbox tiles first on "Drivers near you", OpenStreetMap as the quiet fallback.
usage: python3 -I map1_patch.py <app-root> [--check]
Every edit must match exactly once (index and map loaders: the counts below), or nothing is written.
New files: PickDriverMap-map1.js, Drivers-map1.js, Home-map1.js, ow-mapbox-logo-map1.svg. The old ones stay for open sessions.
Edits index-WguBc3sX.js (names only). Build id not touched. The key is OW_MB_KEY in PickDriverMap-map1.js."""
import sys,os
root=sys.argv[1];here=os.path.dirname(os.path.abspath(__file__));chk="--check" in sys.argv
rd=lambda p:open(p,encoding="utf-8",newline="").read()
def ed(name,s,E):
  for i,(a,b,*c) in enumerate(E,1):
    n=s.count(a);w=c[0] if c else 1
    if n!=w: sys.exit(f"STOP {name} edit {i}: expected {w}, found {n}. Nothing written.")
    s=s.replace(a,b)
  return s
M="PickDriverMap-life3.js";MN="PickDriverMap-map1.js"
s=rd(os.path.join(root,M))
g0=s.index('            t.jsx("g", { "data-ow": "pdm-tiles"');g1=s.index("\n",g0)
at='(seatsOk ? "calc(106px + env(safe-area-inset-top))" : "calc(60px + env(safe-area-inset-top))")'
s=ed(M,s,[
 ('const PDM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";\n',rd(os.path.join(here,"map1_tiles.js"))),
 ('const tilesFor = (pos, k, w, h) => {\n','const tilesFor = (pos, k, w, h, mb) => {\n'),
 # Mapbox serves 512 tiles: one covers what four 256 tiles cover, for one request
 ('  const z = Math.max(3, Math.min(19, Math.round(Math.log2(156543.03392 * Math.cos((pos.lat * Math.PI) / 180) * k))));\n  const size = 256 * (',
  '  const z = Math.max(3, Math.min(mb ? 20 : 19, Math.round(Math.log2(156543.03392 * Math.cos((pos.lat * Math.PI) / 180) * k)))) - (mb ? 1 : 0);\n  const size = (mb ? 512 : 256) * ('),
 ('  if (!(size > 40 && size < 900)) return [];','  if (!(size > (mb ? 80 : 40) && size < (mb ? 1800 : 900))) return [];'),
 ('href: PDM_TILE_URL.replace(','href: (mb ? OW_MB_URL : PDM_TILE_URL).replace('),
 ('out.push({ key: z + "/" + tx','out.push({ key: (mb ? "m" : "") + z + "/" + tx'),
 ('  const [off, setOff] = R.useState({ x: 0, y: 0 });\n','  const [off, setOff] = R.useState({ x: 0, y: 0 });\n  const [mb, setMb] = R.useState(owMbOk);\n'),
 (s[g0:g1],'            t.jsx(OwTiles, { pos: vpos, k, w: dim.w, h: dim.h, isDark, mb, onFail: () => mb && (owMbFail(), setMb(!1)) }),'),
 ('      pos && t.jsx("a", { href: "https://www.openstreetmap.org/copyright"','      pos && mb && t.jsx(OwMbCredit, { lang, top: '+at+' }),\n      pos && !mb && t.jsx("a", { href: "https://www.openstreetmap.org/copyright"'),
])
out={MN:s}
for a,b in(("Drivers-cards3.js","Drivers-map1.js"),("Home-drv2.js","Home-map1.js")): out[b]=ed(a,rd(os.path.join(root,a)),[(M,MN)])
I="index-WguBc3sX.js"
out[I]=ed(I,rd(os.path.join(root,I)),[(M,MN),("Drivers-cards3.js","Drivers-map1.js",2),("Home-drv2.js","Home-map1.js",2)])
out["ow-mapbox-logo-map1.svg"]=rd(os.path.join(here,"ow-mapbox-logo-map1.svg"))
if not chk:
  for f,x in out.items(): open(os.path.join(root,f),"w",encoding="utf-8",newline="").write(x)
print("ok",len(out),"files","checked" if chk else "written")
