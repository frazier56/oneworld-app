#!/usr/bin/env python3
"""TILESFROST2 (keeps the old WorldFeed chunk byte for byte; mobile frost; shimmer width). TILESFROST: frostier app tiles, subtler shimmer, drop OneSocial tile, centre last row.
Re-runnable on a fresh checkout of oneworld-app main: python3 _candidate/tiles-frost/apply_tiles.py [repo_root]"""
import sys,os,re,json,hashlib,subprocess
root=sys.argv[1] if len(sys.argv)>1 else '.'
os.chdir(root)
OLD='WorldFeed-PUDt8xLx.js'; NEW='WorldFeed-TfFrost2.js'
BUILD_NEW='20261218460000-tilesfrost2'
host=[f for f in os.listdir('.') if re.fullmatch(r'index-[A-Za-z0-9_-]+\.js',f) and OLD in open(f,encoding='utf-8').read()]
assert len(host)==1,host
host=host[0]
src_name=OLD
if not os.path.exists(OLD):
    # already applied? then source is NEW
    assert os.path.exists(NEW),'no source chunk'
    src_name=NEW
s=open(src_name,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:60],s.count(a))
    s=s.replace(a,b)
if src_name==OLD:
    # 1) remove OneSocial tile
    i=s.index(',{en:"OneSocial",es:"OneSocial",subEn:"Your social score"')
    j=s.index('}];function Dr(',i)
    s=s[:i]+s[j+1:]
    # 2) grid: 6 columns, each tile spans 2; a short last row is centred
    rep('gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"10px",width:"100%",maxWidth:"340px"','gridTemplateColumns:"repeat(6,minmax(0,1fr))",gap:"10px",width:"100%",maxWidth:"340px"')
    rep('style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"8px",minHeight:"104px"',
        'style:{gridColumn:(o%3===2&&i===o-2)?"2 / span 2":(o%3===2&&i===o-1)?"4 / span 2":(o%3===1&&i===o-1)?"3 / span 2":"span 2",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"8px",minHeight:"104px"')
    # 3) more frost: lighter translucent tint, extra top gloss layer, heavier blur; gloss insets kept
    rep('background:"linear-gradient(145deg,rgba(60,68,92,.62) 0%,rgba(18,22,36,.78) 55%,rgba(10,13,24,.86) 100%)"',
        'background:"radial-gradient(120% 70% at 18% 0%,rgba(255,255,255,.20) 0%,rgba(255,255,255,0) 62%),linear-gradient(145deg,rgba(120,134,172,.34) 0%,rgba(52,62,92,.38) 55%,rgba(30,38,62,.46) 100%)",WebkitBackdropFilter:"blur(30px) saturate(1.7) brightness(1.1)",backdropFilter:"blur(30px) saturate(1.7) brightness(1.1)"')
    k=s.index('function Dr(')  # shadow string also used by another row-tile component: touch only the grid tile
    a0='inset 1.5px 1.5px 0 rgba(255,255,255,.55),inset 0 1px 6px rgba(255,255,255,.14),inset -1.5px -1.5px 0 rgba(0,0,0,.55),0 12px 32px rgba(0,0,0,.5)'
    assert s[k:].count(a0)==1
    s=s[:k]+s[k:].replace(a0,'inset 1.5px 1.5px 0 rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.10),inset 0 1px 8px rgba(255,255,255,.18),inset -1.5px -1.5px 0 rgba(0,0,0,.45),0 12px 32px rgba(0,0,0,.42)')
    # 4) shimmer: grid tiles only, much subtler (opacity .16->.05, width 45->28%, 4.5s->10s, longer delay)
    rep('@media (prefers-reduced-motion:reduce){.ow-pop{animation:none!important;opacity:1!important}.ow-tile::after{animation:none}}`',
        '[data-ow-app-tile].ow-tile::after{width:28%;min-width:0;background:linear-gradient(105deg,transparent,rgba(255,255,255,.05),transparent);animation:ow-shimmer 10s ease-in-out 2.4s infinite}\n@media (hover:none),(pointer:coarse){[data-ow-app-tile].ow-tile{-webkit-backdrop-filter:blur(30px) saturate(1.7) brightness(1.1)!important;backdrop-filter:blur(30px) saturate(1.7) brightness(1.1)!important}}\n@media (prefers-reduced-transparency:reduce){[data-ow-app-tile].ow-tile{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:rgba(38,46,72,.94)!important}}\n@media (prefers-reduced-motion:reduce){.ow-pop{animation:none!important;opacity:1!important}.ow-tile::after,[data-ow-app-tile].ow-tile::after{animation:none}}`')
    open(NEW,'w',encoding='utf-8').write(s)
    # TILESFROST2: the old chunk stays byte for byte (loaded shells and rollback still import it)
h=open(host,encoding='utf-8').read()
assert h.count(OLD)==2,h.count(OLD)
h=h.replace(OLD,NEW)
cur=json.load(open('app-version.json'))['buildId']
assert cur<BUILD_NEW or cur==BUILD_NEW,cur
h=h.replace(cur,BUILD_NEW)
open(host,'w',encoding='utf-8').write(h)
v=json.load(open('app-version.json')); v['buildId']=BUILD_NEW; v['builtAt']='2026-12-19T06:30:00.000Z'
json.dump(v,open('app-version.json','w'),separators=(',',':'))
print('ok',host,NEW,BUILD_NEW)
