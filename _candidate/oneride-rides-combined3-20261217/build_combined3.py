#!/usr/bin/env python3
"""combined3: patch combined2 (70c82c24) in place. Fails loudly on any anchor miss.
Usage: python3 build_combined3.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json,glob
root,BID=sys.argv[1:3]
os.chdir(root)
here=os.path.dirname(os.path.abspath(__file__))
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
OLDPA=re.search(r'PlacesAny-[A-Za-z0-9_-]+\.js',idx).group(0)
OLDSP=glob.glob('SavedPlaces-*.js')[0]
assert len(glob.glob('SavedPlaces-*.js'))==1
# ================= PlacesAny: progressive, name-relevant search + permission race
pa=rd(OLDPA)
HELP=r'''
/* combined3: name relevance (accent/space/word-order tolerant) + per-query/tier cache */
function owNm(s){return String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()}
const owSt=t=>t.length>4?t.replace(/[aeiou]s?$/,""):t;
function owRel(q,x){const sf=x&&x.structured_formatting||{},mn=owNm(sf.main_text||""),all=owNm((sf.main_text||"")+" "+(sf.secondary_text||"")+" "+((x&&x.description)||"")),qt=owNm(q).split(" ").filter(Boolean);if(!qt.length)return 0;const tt=all.split(" ").filter(Boolean).map(owSt),mt=mn.split(" ").filter(Boolean).map(owSt),hit=a=>qt.every(wd=>{const s=owSt(wd);return a.some(t=>t.startsWith(s)||t.length>=4&&s.startsWith(t))});if(hit(mt))return 3;if(hit(tt))return 2;const qj=qt.join("");if(qj.length>=6){let rest=qj,cov=0,used=0;for(const t of[...new Set(tt.filter(t=>t.length>=3))].sort((a,b)=>b.length-a.length))if(rest.includes(t)){rest=rest.replace(t,"\u0000");cov+=t.length;used++}if(used>=2&&cov/qj.length>=.8)return 1}return 0}
const owQC=new Map;
'''
pa=once(pa,'const OWBK="ow_pickup_bias_v2:";',HELP+'const OWBK="ow_pickup_bias_v2:";')
# item 4: a held position delivered after permission was denied must not dispatch a reverse lookup
pa=once(pa,'if(dv)try{const _=await j();let cc=owDevCC;','if(dv)try{const _=await j();if(g0!==owGen||(await owPerm())!=="granted")return null;let cc=owDevCC;')
# anchor region for the state tier
pa=once(pa,'return{loc:g,cc}};let e=(P||"").trim();','const reg=m?String(((m.address_components||[]).find(z=>(z.types||[]).includes("administrative_area_level_1"))||{}).long_name||"")||null:null;return{loc:g,cc,reg}};let e=(P||"").trim();')
pa=once(pa,'owShown=u.useRef(!1);','owShown=u.useRef(!1),owDb=u.useRef(0);')
# provider wrapper: tiered radius, cache
old_rn='owBase={sessionToken:W.current,...owTypes,..._?{locationBias:{center:_,radius:3e4},origin:_}:{}},owRn=(q2,cs)=>new Promise(r=>p.getPlacePredictions({input:q2,...owBase,...cs&&cs.length?{componentRestrictions:{country:cs}}:{}},(a,b2)=>r([a,b2]))),'
new_rn=('owRn=(q2,cs,rad)=>{const bias=_?(rad===0?{origin:_}:{locationBias:{center:_,radius:rad||3e4},origin:_}):{},k=[owK0,P||"",q2,(cs||[]).join(","),rad==null?3e4:rad,c].join("|"),ht=owQC.get(k);if(ht&&Date.now()-ht.t<3e5)return Promise.resolve(ht.r);'
 'return new Promise(r=>p.getPlacePredictions({input:q2,sessionToken:W.current,...owTypes,...bias,...cs&&cs.length?{componentRestrictions:{country:cs}}:{}},(a,b2)=>{const out=[a,b2];if(b2==="OK"||b2==="ZERO_RESULTS"){owQC.size>200&&owQC.clear();owQC.set(k,{t:Date.now(),r:out})}r(out)}))},')
pa=once(pa,old_rn,new_rn)
# gating flag
pa=once(pa,'owSeen=new Map,owOk=()=>','owGate=(c==="any"||c==="establishment")&&!/\\d/.test(e),owRk=x=>owGate?Math.max(...owQs.map(q2=>owRel(q2,x))):1,owSeen=new Map,owOk=()=>')
# owShow: only name-relevant rows count; relevant first; clear the wider note when shown
pa=once(pa,'rows=[...owSeen.values()].sort((x,y2)=>(x.owT-y2.owT)||','rows=[...owSeen.values()].filter(x=>x.owR>0).sort((x,y2)=>(y2.owR-x.owR)||(x.owT-y2.owT)||')
pa=once(pa,'owShown.current=!0;q(!1),R(','owShown.current=!0;owSetMsg(null);q(!1),R(')
pa=once(pa,'owSeen.set(x.place_id,{...x,owT:tier})','owSeen.set(x.place_id,{...x,owT:tier,owR:owRk(x)})')
# tiers
a=pa.index('const owQ0=owC?');b=pa.index('if(!owOk())return;if(owSeen.size){await owShow();')
tiers=('const owQ0=owC?[owQs[0],owQs[0]+" "+owC,...owQs.slice(1)]:owQs,owLoc=(owB&&owB.reg)||"",owTierRun=async(tier,qs2,cs,rad)=>{if(!owOk())return;await Promise.all([...new Set(qs2)].map(q2=>owRn(q2,cs,rad).then(r=>(owPush(r,tier),r))));await owShow()};\n'
 'const owA=await Promise.all(owQ0.map(q2=>owRn(q2,plan.prim,5e3).then(r=>(owPush(r,0),r))));await owShow();\n'
 '/* neighbourhood (5 km) -> city (50 km) -> state -> country -> continent. The first tier with a NAME match wins; widening is calm and cancelled by any new keystroke. */\n'
 'if(!owShown.current&&owOk()){owSetMsg("wider");await owTierRun(1,[owQs[0],...owC?[owQs[0]+" "+owC]:[],...owQs.slice(1,2)],plan.prim,5e4)}\n'
 'if(!owShown.current&&owOk()){if(owLoc)await owTierRun(2,[owQs[0]+" "+owLoc,...owQs.slice(1,2).map(x=>x+" "+owLoc)],plan.prim,0)}\n'
 'if(!owShown.current&&owOk())await owTierRun(3,[owQs[0],...owQs.slice(1,2)],plan.prim,0);\n'
 'for(const bt of plan.batches){if(!owOk()||owShown.current)break;await owTierRun(4,[owQs[0],...owQs.slice(1,2)],bt,0)}\n')
pa=pa[:a]+tiers+pa[b:]
# empty state clears the wider note (existing code sets "empty"); zero-result path
pa=once(pa,'owSetMsg("empty")}return}const g=','owSetMsg("empty")}else owSetMsg(null);return}const g=')
# debounce typing: one search per pause, earlier ones are cancelled by the generation guard
pa=once(pa,'onChange:e=>{owSel.current++,o(e.target.value),J(e.target.value)}','onChange:e=>{const v=e.target.value;owSel.current++,h.current++,o(v),clearTimeout(owDb.current);if(v.trim().length<3){J(v);return}owDb.current=setTimeout(()=>{$.current&&$.current.contains(document.activeElement)&&J(v)},180)}')
# message text
pa=once(pa,'owMsg&&d.jsx("p",{role:"status",className:"mt-1 text-[11px] leading-snug opacity-60",children:owMsg==="verify"?',
 'owMsg&&d.jsx("p",{role:"status",className:"mt-1 text-[11px] leading-snug opacity-60",children:owMsg==="wider"?K(C,"Searching wider…","Buscando más lejos…"):owMsg==="verify"?')
pan='PlacesAny-'+h8(pa)+'.js'
# ================= SavedPlaces: no reverse lookup after the permission is denied or the request is stale
sp=rd(OLDSP)
sp=once(sp,'const c=pos.p.coords,g=await OWMP();\n','const c=pos.p.coords,g=await OWMP();\nif(await deny()){setS(stale()?"idle":"denied");return}\nif(stale()){setS("idle");return}\n')
spn='SavedPlaces-'+h8(sp)+'.js'
# ================= Request: saved drop-off accepted for an ordinary same-country pickup
rq=rd(OLDREQ)
rq=once(rq,'if(g.id==="saved"&&pg&&pg.cont)return!1;','if(g.id==="saved"&&pg&&pg.cont){const sc=String(g.country).toUpperCase();return sc===String(pg.country).toUpperCase()&&!["RU","TR","KZ","EG"].includes(sc)}')
req_new=rq.replace(OLDPA,pan).replace(OLDSP,spn)
rn='Request-Rc'+h8(req_new)+'.js'
idx=idx.replace(OLDREQ,rn).replace(OLDPA,pan)
assert idx.count(rn)==2 and idx.count(pan)==2,(idx.count(rn),idx.count(pan))
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1; idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
for old in [OLDREQ,OLDPA,OLDSP]: os.remove(old)
w(pan,pa);w(spn,sp);w(rn,req_new);w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T00:05:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rn,'places':pan,'sp':spn}))
