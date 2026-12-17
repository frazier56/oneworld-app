#!/usr/bin/env python3
"""apply_search_v5.py - re-applies the bilingual search v5 fixes onto a Request chunk + PlacesAny chunk.
Usage: apply_search_v5.py SRC_DIR OUT_DIR [--places NAME] [--request NAME] [--build ID]
SRC_DIR must hold the places chunk, the Request chunk, index and app-version.json.
Every anchor must match EXACTLY once; otherwise the script exits 1 and writes nothing.
"""
import sys, os, re, json
src, out = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
def opt(k, d):
    return args[args.index(k)+1] if k in args else d
OLD_PLACES = opt('--old-places', 'PlacesAny-V4_RtIlj.js')
OLD_REQ    = opt('--old-request', 'Request-yV3-3yY8.js')
OLD_INDEX  = opt('--index', 'index-WguBc3sX.js')
NEW_PLACES = opt('--places', 'PlacesAny-V5_Qm7Rt2.js')
NEW_REQ    = opt('--request', 'Request-yV5-Lp3Kd9.js')
BUILD      = opt('--build', '20261217220000-bilingualsearch5')
fail = []
def sub1(s, old, new, label):
    n = s.count(old)
    if n != 1:
        fail.append(f'ANCHOR {label}: expected 1 match, found {n}')
        return s
    return s.replace(old, new)
def subN(s, old, new, label, cnt):
    n = s.count(old)
    if n != cnt:
        fail.append(f'ANCHOR {label}: expected {cnt} matches, found {n}')
        return s
    return s.replace(old, new)

P = open(os.path.join(src, OLD_PLACES), encoding='utf-8').read()
R = open(os.path.join(src, OLD_REQ), encoding='utf-8').read()
I = open(os.path.join(src, OLD_INDEX), encoding='utf-8').read()

# ---------- PlacesAny: fix 1 (transcontinental primary) ----------
P = sub1(P,
 'function owOKV(v,al,pr,ct){if(!v||!v.cc||!al||!al.has(v.cc))return!1;if(pr&&pr.has(v.cc))return!0;return!ct||owGeoCont(v)===ct}',
 'function owAnchCont(plan,loc){let c=plan&&plan.cont||null;const m=plan&&plan.main;if(m&&OWTRANS[m]&&loc){try{const la=typeof loc.lat==="function"?loc.lat():loc.lat,ln=typeof loc.lng==="function"?loc.lng():loc.lng;if(Number.isFinite(la)&&Number.isFinite(ln)){const d=OWTRANS[m]({cc:m,lat:la,lng:ln});if(d)c=d}}catch{}}return c}\n'
 'function owOKV(v,al,pr,ct){if(!v||!v.cc||!al||!al.has(v.cc))return!1;if(typeof v.lat!=="number"||typeof v.lng!=="number"||!Number.isFinite(v.lat)||!Number.isFinite(v.lng))return!1;return!ct||owGeoCont(v)===ct}',
 'owOKV')
P = sub1(P, 'owContR.current=plan.cont||null;', 'const owCt=owAnchCont(plan,_);owContR.current=owCt;', 'owContR')
P = sub1(P, 'owOKV(ccs[i],owAllow,owPrimS,plan.cont)', 'owOKV(ccs[i],owAllow,owPrimS,owCt)', 'owShow filter')

# ---------- Request chunk ----------
R = sub1(R, 'from"./' + OLD_PLACES + '"', 'from"./' + NEW_PLACES + '"', 'places import')
R = sub1(R, 'OWDG=r.useRef({}),OWLR=r.useRef("")',
 'OWDG=r.useRef({}),OWLR=r.useRef(""),[OWGT,setOWGT]=r.useState(0),OWCUR=r.useRef("")', 'hooks')

HELPERS = (
 'OWCUR.current=[i.trim(),d.map(n=>n.trim()).join("|"),u.trim()].join("\u2192");'
 'function OWGL(l){const k=String(l||"").trim(),g=k&&OWDG.current[k];return g&&g.id&&Number.isFinite(g.lat)&&Number.isFinite(g.lng)&&/^[A-Z]{2}$/.test(g.country||"")&&g.scope===P?g:null}'
 'function OWGG(){const o={},pk=x=>{const g=OWGL(x);return g?{l:String(x).trim(),g:{id:g.id,scope:g.scope,country:g.country,lat:g.lat,lng:g.lng,cont:g.cont||null}}:null};o.pu=pk(i);o.st=d.map(pk);o.dr=pk(u);return o}'
 'function OWHG(R0){try{const g=R0&&R0.gg;if(!g||typeof g!=="object")return;const ok=x=>x&&typeof x.l==="string"&&x.g&&typeof x.g.id==="string"&&x.g.id&&Number.isFinite(x.g.lat)&&Number.isFinite(x.g.lng)&&/^[A-Z]{2}$/.test(x.g.country||"")&&x.g.scope===P,put=(x,cur)=>{if(ok(x)&&typeof cur==="string"&&x.l===cur.trim()){OWDG.current[x.l]=x.g;return!0}return!1},st=Array.isArray(R0.st)?R0.st:[];if(put(g.pu,R0.pu))setPV({c:g.pu.g.country,l:g.pu.l,s:"place"});(Array.isArray(g.st)?g.st:[]).forEach((x,ix)=>{put(x,st[ix])});put(g.dr,R0.dr)}catch{}}'
 'function OWVD(){const bad=(en,es)=>a(e,en,es),pg=OWGL(i),rel=g=>{if(!VI)return!0;if(pg&&pg.cont&&g.cont)return g.cont===pg.cont;return String(g.country).toUpperCase()===String(VI.c).toUpperCase()};for(const n of d){const g=OWGL(n);if(!g||!rel(g))return bad("Pick each stop from the list.","Elija cada parada de la lista.")}const g=OWGL(u);if(!g||!rel(g))return bad("Pick the drop-off from the list.","Elija el destino de la lista.");return null}'
)
R = sub1(R, 'async function oe(){if(UN)return UCk();', HELPERS + 'async function oe(){if(UN)return UCk();', 'oe head')
R = sub1(R, 'if(OWSTALE&&OWCF.current!==OWK){setOWCO(!0);return}BZ.current=!0,F(!0),w(null);',
 'if(OWSTALE&&OWCF.current!==OWK){setOWCO(!0);return}const OWBAD=OWVD();if(OWBAD){w(OWBAD);return}const OWSN0=OWCUR.current;BZ.current=!0,F(!0),w(null);', 'oe guard')
R = sub1(R, 'OWGEO(i.trim(),OWRG),Promise.all(d.map(n=>OWGEO(n.trim(),OWRG))),OWGEO(u.trim(),OWRG)]',
 'OWGEO(i.trim(),OWRG),Promise.resolve([]),Promise.resolve(null)]', 'geo calls')
R = sub1(R, '.catch(()=>[null,[],null]),o=await De({',
 '.catch(()=>[null,[],null]);if(OWCUR.current!==OWSN0){w(a(e,"The addresses changed. Check them and send again.","Las direcciones cambiaron. Revise y env\u00ede de nuevo."));return}const o=await De({', 'stale check')
R = sub1(R, '...(OWGD(n)||(OWGP[1]||[])[ix]||{})', '...(OWGD(n)||{})', 'stop fallback')
R = sub1(R, '...(OWGD(u)||OWGP[2]||{})', '...(OWGD(u)||{})', 'drop fallback')
R = subN(R, 'ck:CK,lx:LX}', 'ck:CK,lx:LX,gg:OWGG()}', 'pending gg', 2)
R = sub1(R, 'ck:CK,lx:LX,ak:OWAK}))', 'ck:CK,lx:LX,ak:OWAK,gg:OWGG()}))', 'draft gg')
R = sub1(R, '[i,d,u,E,$,RT,B,m,L,H,CK,LX,OWAK,l,P]);', '[i,d,u,E,$,RT,B,m,L,H,CK,LX,OWAK,l,P,OWGT]);', 'draft deps')
R = sub1(R, 'N(UN.st||[]),z(UN.dr||""),', 'N(UN.st||[]),z(UN.dr||""),OWHG(UN),', 'hydrate pending')
R = sub1(R, 'typeof D.dr=="string"&&z(D.dr);', 'typeof D.dr=="string"&&z(D.dr);OWHG(D);', 'hydrate draft')
R = sub1(R, 's.guard&&(OWDG.current[fl]=s.guard);', 's.guard&&(OWDG.current[fl]=s.guard,setOWGT(x=>x+1));', 'pickup select')
R = subN(R, 's&&s.guard&&s.placeId&&fl&&(OWDG.current[fl]=s.guard)}', 's&&s.guard&&s.placeId&&fl&&(OWDG.current[fl]=s.guard,setOWGT(x=>x+1))}', 'stop/drop select', 2)

# ---------- Index: chunk names + build id ----------
I = subN(I, 'Request-yV3-3yY8.js', NEW_REQ, 'index request', 2)
I = sub1(I, OLD_PLACES, NEW_PLACES, 'index places')
m = re.findall(r'u2="(\d{14}-[a-z0-9]+)"', I)
if len(m) != 1:
    fail.append(f'ANCHOR u2 build constant: found {len(m)}')
else:
    I = I.replace('u2="' + m[0] + '"', 'u2="' + BUILD + '"')

if fail:
    print('FAILED - nothing written:\n  ' + '\n  '.join(fail)); sys.exit(1)
os.makedirs(out, exist_ok=True)
open(os.path.join(out, NEW_PLACES), 'w', encoding='utf-8').write(P)
open(os.path.join(out, NEW_REQ), 'w', encoding='utf-8').write(R)
open(os.path.join(out, OLD_INDEX), 'w', encoding='utf-8').write(I)
h, mo = BUILD[:8], BUILD
iso = f'{BUILD[:4]}-{BUILD[4:6]}-{BUILD[6:8]}T{BUILD[8:10]}:{BUILD[10:12]}:{BUILD[12:14]}.000Z'
open(os.path.join(out, 'app-version.json'), 'w').write(json.dumps({'buildId': BUILD, 'builtAt': iso}, separators=(',', ':')))
print('OK', NEW_PLACES, len(P), NEW_REQ, len(R), OLD_INDEX, len(I))
