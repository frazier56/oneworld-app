#!/usr/bin/env python3
"""RIDFORM12 apply step (RIDFORM11 + class-basis fix, Home copy, Send disabled while pricing). Re-runnable on any newer main: run from the repo root of a checkout of main.
Reads the CURRENT Request chunk named in the host, patches it, writes a new hashed chunk, repoints the host, bumps build id + manifest.
Usage: python3 _candidate/ridform11/apply11.py [BUILD_ID]"""
import re,sys,os,json,hashlib,base64
BUILD=sys.argv[1] if len(sys.argv)>1 else "20261218440000-ridform12"
def rd(p): return open(p,encoding="utf-8").read()
def wr(p,s): open(p,"w",encoding="utf-8",newline="").write(s)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
def one(s,old,new):
    n=s.count(old)
    assert n==1,("expected 1 got %d for %r"%(n,old[:90]))
    return s.replace(old,new)
HOST=[f for f in os.listdir(".") if re.fullmatch(r"index-WguBc3sX\.js",f)][0]
ix=rd(HOST)
refs=set(re.findall(r"Request-[A-Za-z0-9_-]{8,10}\.js",ix)); 
cands=[r for r in refs if "ridform"!="x" and "const OWASn" in rd(r)]
assert len(cands)==1,cands
OLD=cands[0]; s=rd(OLD)
assert "OWRF11" not in s, "already patched"

CSS=("[data-ow=ride-price-line]{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;column-gap:8px;row-gap:0;max-width:100%}"
"[data-ow=ride-price-suggested]{margin:0;max-width:100%}"
"[data-ow=ride-price-suggested].ow-pr-amt{font-size:clamp(20px,7.2vw,26px);line-height:1.15;white-space:nowrap}"
"[data-ow=ride-price-suggested][data-empty]{font-size:clamp(11px,3.3vw,13px);font-weight:600;line-height:1.35;color:#9b1c1c;text-wrap:balance}"
".dark [data-ow=ride-price-suggested][data-empty]{color:#f87171}"
"[data-ow=ride-usd]{font-size:clamp(11px,3.4vw,13px);font-weight:600;opacity:.6;white-space:nowrap;font-variant-numeric:tabular-nums}"
"[data-ow=ride-fx-line]{margin:0;text-align:center;font-size:11px;line-height:1.3;opacity:.6}"
"[data-ow=ride-car-basis]{margin:0;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 6px;font-size:12.5px;font-weight:600;line-height:1.3;opacity:.72;text-align:center}"
"[data-ow=ride-car-basis] .ow-dot{width:4px;height:4px;border-radius:50%;background:currentColor;display:inline-block}"
"[data-ow=ride-counter-note]{margin:0;text-align:center;font-size:12px;line-height:1.35;opacity:.65}"
"[data-ow=route-map]{height:212px!important;margin:0 -12px;width:calc(100% + 24px)!important;border-radius:16px!important}")

# 1 imports: rate hook + USD hint hook
s=one(s,'import{u as OWRU}from"./MoneyHint-B3ORNHdt.js"','import{u as OWRU,a as OWHN}from"./MoneyHint-B3ORNHdt.js"')
# 2 state: stable stop ids
s=one(s,'[d,N]=r.useState([]),','[d,N]=r.useState([]),OWSI=r.useRef([]),OWSN=r.useRef(0),OWsid=ix=>{const a=OWSI.current;a.length>d.length&&a.splice(d.length);while(a.length<d.length)a.push(++OWSN.current);return a[ix]},')
# 3 hooks + helpers right after owRate
s=one(s,'owRate=OWRU(),','owRate=OWRU(),OWHFN=OWHN(),OWUSDf=z=>{const g=OWHFN(z,l);return g&&g.text?g.text:null},OWCTf=()=>{let b=null;for(const o of OWOP)(!b||o.p>b.p)&&(b=o);return b&&b.r?CN(e,b.c,b.l):""},OWRF11=1,')
# 3b class provenance: remember whether ANY driver in a (class, luxury) group has a recognized class; OWCTf reads the same winning OWOP entry as the price
s=one(s,'const c0=CL.includes(q.vehicle_class)?q.vehicle_class:"regular",l0=!!q.is_luxury;mp.set(c0+"|"+(l0?1:0),{c:c0,l:l0,w:CF(50,20,"USD",c0,l0)})}',
 'const c0=CL.includes(q.vehicle_class)?q.vehicle_class:"regular",l0=!!q.is_luxury,k0=c0+"|"+(l0?1:0),pv0=mp.get(k0);mp.set(k0,{c:c0,l:l0,w:CF(50,20,"USD",c0,l0),r:!!(pv0&&pv0.r)||CL.includes(q.vehicle_class)})}')
# 3c Send is disabled while the outbound (or return) price is still being worked out; submit behavior otherwise unchanged
s=one(s,'"aria-busy":j||OWQV8.busy,className:"btn-primary mt-4 w-full disabled:opacity-50"',
 '"aria-busy":j||OWQV8.busy,disabled:!UN&&OWACT&&(owQw(OWQo)||RT&&!LG&&owQw(OWQr)),className:"btn-primary mt-4 w-full disabled:opacity-50"')
# 4 exchange rate: es-CO too
s=one(s,'OWFX=e==="en"&&l==="COP"&&owRate?t.jsx("span",{"data-ow":"ride-fx",children:"Exchange rate 1 USD = "+new Intl.NumberFormat("en-US").format(Math.round(owRate))+" COP"}):null',
 'OWFX=l==="COP"&&owRate?t.jsx("span",{"data-ow":"ride-fx",children:(e==="en"?"Exchange rate 1 USD = ":"Tasa de cambio: 1 USD = ")+new Intl.NumberFormat(e==="en"?"en-US":"es-CO").format(Math.round(owRate))+" COP"}):null')
# 5 remove the price box under the map
s=one(s,'prices:S&&VI?OWPRL:null,owSub:S&&VI?OWSUB:null','prices:null,owSub:null')
# 6 replace first-driver copy with hidden style tag (the counter-offer copy lives under the price)
s=one(s,'t.jsx("p",{className:"text-[12.5px] leading-snug opacity-65",children:a(e,"The first driver to accept gets the ride.","El primer conductor que acepte se lleva el viaje.")}),',
 't.jsx("style",{hidden:!0,children:%s}),'%json.dumps(CSS))
# 7 price once: COP + USD on one line, rate below, car type, counter copy
old7=('t.jsx("p",{"data-ow":"ride-price-suggested","aria-live":"polite",className:"text-center text-[26px] font-extrabold",children:x>0?W(x,l,!0):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…"):a(e,"Add pickup and drop-off to see the price","Agregue recogida y destino para ver el precio")}),'
 'x>0&&!OWQS.some(z=>Math.abs(z-x)<.005)&&OWOP.every(o=>Math.abs(o.p-x)>=.005)&&t.jsx(Se,{amount:x,currency:l,className:"text-center"}),')
new7=('t.jsxs("div",{"data-ow":"ride-price-line",children:[t.jsx("p",{"data-ow":"ride-price-suggested","data-empty":x>0||i.trim()&&u.trim()?void 0:"1","aria-live":"polite",className:"text-center font-extrabold"+(x>0?" ow-pr-amt":""),children:x>0?W(x,l,!0):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…"):a(e,"Add pickup and drop-off to see the price","Agregue recogida y destino para ver el precio")}),x>0&&OWUSDf(x)&&t.jsx("span",{"data-ow":"ride-usd",children:"≈ "+OWUSDf(x)})]}),'
 'x>0&&OWFX&&t.jsx("p",{"data-ow":"ride-fx-line",children:OWFX}),'
 'x>0&&OWCTf()&&t.jsxs("p",{"data-ow":"ride-car-basis",children:[t.jsx("span",{children:a(e,"Based on car type","Según el tipo de vehículo")}),t.jsx("span",{className:"ow-dot","aria-hidden":"true"}),t.jsx("span",{children:OWCTf()})]}),'
 'x>0&&t.jsx("p",{"data-ow":"ride-counter-note",children:a(e,"The driver can accept this price or send back a counter offer. You cannot counter again, but you can message the driver in Messages.","El conductor puede aceptar este precio o enviar una contraoferta. Usted no puede contraofertar de nuevo, pero puede escribirle al conductor en Mensajes.")}),')
s=one(s,old7,new7)
# 8 stops: stable ids, late selections resolve by id (never by a stale index)
s=one(s,'!OWG&&d.map((s,o)=>t.jsx(f,{label:v(e,"Stop {0}"','!OWG&&(OWsid(0),d.map((s,o)=>t.jsx(f,{label:v(e,"Stop {0}"')
s=one(s,'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current["s"+o]={...s.guard,_l:fl},setOWGT(x=>x+1))},id:`ride-stop-${o}`',
 'onSelectParts:(sid=>s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"",ox=OWSI.current.indexOf(sid);ox>=0&&s&&s.guard&&s.placeId&&fl&&(OWDG.current["s"+ox]={...s.guard,_l:fl},setOWGT(x=>x+1))})(OWsid(o)),id:`ride-stop-${o}`')
s=one(s,'value:s,onChange:n=>N(y=>y.map((g,ie)=>ie===o?n:g)),placeholder:a(e,"Search for an address","Buscar dirección")})}),t.jsx("button",{type:"button",onClick:()=>{for(let k=o;',
 'value:s,onChange:(sid=>n=>{const ox=OWSI.current.indexOf(sid);ox>=0&&N(y=>y.map((g,ie)=>ie===ox?n:g))})(OWsid(o)),placeholder:a(e,"Search for an address","Buscar dirección")})}),t.jsx("button",{type:"button",onClick:()=>{OWsid(0);OWSI.current.splice(o,1);for(let k=o;')
s=one(s,'children:"×"})]})},o)),!OWG&&d.length<Te','children:"×"})]})},OWsid(o)))),!OWG&&d.length<Te')
# 9 swap (return trip) reverses ids with the stops
s=one(s,'N([...fd].reverse()),','(OWsid(0),OWSI.current.reverse(),N([...fd].reverse())),')
# 10 OneRide Home copy: rider picks a driver and sends a suggested offer; driver can accept or counter (EN + es-CO)
hrefs=sorted(set(re.findall(r"Home-[A-Za-z0-9_-]{8,10}\.js",ix)))
hc=[r for r in hrefs if os.path.exists(r) and "Pick a driver, send your stops and time" in rd(r)]
assert len(hc)==1,hc
HOLD=hc[0]; hs=rd(HOLD)
hs=one(hs,'s(a,"The driver replies with a price.","El conductor responde con un precio.")','s(a,"You pick a driver and send a suggested offer. The driver can accept or counter.","Usted elige un conductor y envía una oferta sugerida. El conductor puede aceptarla o contraofertar.")')
hs=one(hs,'s(a,"Pick a driver, send your stops and time, and they reply with a price.","Elija un conductor, envíe sus paradas y la hora, y le responde con un precio.")','s(a,"Pick a driver and send your stops, time and a suggested offer. The driver can accept or counter.","Elija un conductor y envíe sus paradas, la hora y una oferta sugerida. El conductor puede aceptarla o contraofertar.")')
HNEW="Home-"+h8(hs)+".js"
wr(HNEW,hs)
NEW="Request-"+h8(s)+".js"
wr(NEW,s)
ix=one(ix,OLD,NEW) if ix.count(OLD)==1 else ix.replace(OLD,NEW)
assert ix.count(HOLD)>=1; ix=ix.replace(HOLD,HNEW); assert ix.count(HOLD)==0
assert ix.count(NEW)>=1 and ix.count(OLD)==0
m=re.findall(r'\b20\d{12}-[a-z0-9]+\b',ix); assert len(set(m))==1,set(m)
ix=ix.replace(m[0],BUILD)
wr(HOST,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T04:30:00.000Z"},separators=(",",":")))
print("old",OLD,"new",NEW,"build",BUILD,len(s))
