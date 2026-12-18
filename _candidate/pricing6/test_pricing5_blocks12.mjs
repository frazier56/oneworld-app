// Behavioural tests for PRICING5 blocks 1 and 2 by extracting the shipped functions from the built chunks.
import fs from 'fs';
let p=0,f=0;const ok=(c,m)=>{c?p++:(f++,console.log('FAIL',m))};
const R=fs.readFileSync('Request-Pricing6.js','utf8'),P=fs.readFileSync('PriceStepper-Loc5.js','utf8');
const grab=(s,start)=>{const i=s.indexOf(start);if(i<0)throw new Error('missing '+start);let d=0,j=s.indexOf('{',i);for(let k=j;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'){d--;if(d===0)return s.slice(i,k+1)}}};
// ---- block 1
const src=[grab(R,'function owQs('),grab(R,'function owQb('),grab(R,'function OWPSk('),grab(R,'function OWPM(')].join('\n');
const M=(st)=>new Function('st','const a=(e,en,es)=>e==="en"?en:es;const e=st.e||"en";const i=st.i,u=st.u,RT=!!st.RT,LG=!!st.LG,S=st.S,owRn=st.rn||0,OWQV8={price:st.price||"calculating"};function OWPINU(){return !!st.pin}function OWUPD(){return !!(RT&&!LG&&((S&&S.owStale)||(st.OWRS&&st.OWRS.owStale)))}\n'+src+'\nreturn {k:OWPSk(),m:OWPM()}')(st);
const rdy={km:5,minutes:9};
let r=M({i:'A street',u:'B street',S:null});ok(r.k==='bad'&&r.m==='Price unavailable','one-way terminal failure: '+JSON.stringify(r));
r=M({i:'A street',u:'B street',S:null,e:'es'});ok(r.m==='Precio no disponible','es-CO unavailable '+r.m);
r=M({i:'A street',u:'B street',S:void 0,rn:0});ok(r.k==='calc'&&r.m==='Calculating…','pending shows progress');
r=M({i:'A street',u:'B street',S:void 0,rn:1});ok(r.k==='calc','retrying shows progress, not unavailable');
r=M({i:'A street',u:'B street',S:{owStale:!0,km:5,minutes:9}});ok(r.k==='upd','stale shows Updating');
r=M({i:'A street',u:'B street',S:{km:0,minutes:0}});ok(r.k==='bad','unusable route is a terminal failure');
r=M({i:'Pin on the map',u:'B street',S:null,pin:!0});ok(r.k==='pin','unresolved pin: pin confirmation wins over failure');
r=M({i:'',u:'B street',S:null});ok(r.k==='add','empty pickup asks to add');
r=M({i:'A street',u:'B street',S:null,RT:!0,price:'unavailable'});ok(r.k==='bad','round trip terminal failure');
r=M({i:'A street',u:'B street',S:rdy});ok(r.k==='calc','ready with no amount yet: progress (amount renders via x>0)');
// failure then newer attempt: state is derived each render, no stale latch
r=M({i:'A street',u:'B street',S:void 0,rn:2});ok(r.k==='calc','new attempt after failure shows progress');
ok(!/children:x>0\?W\(x,l,!0\):OWPINU\(\)\?a\(e,"Confirm the pin/.test(R),'old fall-through renderer removed');
ok(R.includes('OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWPM()]'),'OWPRL uses the same message');
// ---- block 2
const esc=grab(P,'const owNeu=x=>');// fallback: manual slice
const i0=P.indexOf('const owNeu=x=>'),i1=P.indexOf(',B=e=>',i0);
const lib=P.slice(i0,i1).replace(/^const /,'var ')+';';
const L=new Function(lib+';return {owNeu,owOk,owPt,O}')();
const ll=(la,ln)=>({lat:la,lng:ln});
const dec=u=>decodeURIComponent(u);
let u=L.O({label:'Pin on the map',ll:ll(6.2442,-75.5812)},[],{label:'Calle 10 #5-5',ll:null});
ok(u&&dec(u).includes('origin=6.244200,-75.581200')&&dec(u).includes('destination=Calle 10 #5-5'),'confirmed neutral pickup uses coordinates, destination uses address text: '+u);
ok(!/Pin%20on%20the%20map|Pin on the map/.test(dec(u)),'link never contains the neutral label');
ok(L.O({label:'Pin on the map',ll:null},[],{label:'X street',ll:null})===null,'neutral pickup without coordinates: link omitted');
u=L.O({label:'Calle 10 #5-5',ll:null},[],{label:'Pin en el mapa',ll:ll(6.1,-75.5)});ok(u&&dec(u).includes('destination=6.100000,-75.500000'),'active return: neutral point is the destination');
ok(L.O({label:'A st',ll:null},[],{label:'Pin en el mapa',ll:null})===null,'neutral destination without coordinates omitted');
u=L.O({label:'A st',ll:ll(6.2,-75.5)},[{label:'S1 st',ll:null},{label:'Pin on the map',ll:ll(6.3,-75.6)},{label:'S3 st',ll:ll(6.4,-75.7)}],{label:'Z st',ll:ll(6.5,-75.8)});
ok(dec(u).includes('waypoints=S1 st|6.300000,-75.600000|6.400000,-75.700000'),'ordered waypoints mix address text and coordinates: '+dec(u));
ok(L.O({label:'A st',ll:null},[{label:'Pin on the map',ll:null}],{label:'Z st',ll:null})===null,'unusable neutral stop omits link');
ok(L.O({label:'A st',ll:{lat:NaN,lng:1}},[],{label:'Z st',ll:null}).includes('origin=A%20st'),'non-finite ll falls back to address text');
ok(L.O({label:'A st',ll:{lat:95,lng:1}},[],{label:'Z st',ll:null}).includes('origin=A%20st'),'out-of-range ll falls back to address text');
ok(L.O({label:' ',ll:null},[],{label:'Z st',ll:null})===null,'blank pickup omitted');
// Waze wiring (static): direct current ll, keyed fallback, neutral never used as text
ok(P.includes('owZ=owOk(a)?a.ll:owW&&owW.k===owK?owW.z:null'),'waze uses the current destination ll directly; stored geocode only if its key matches');
ok(P.includes('owNeu(a.label))return;let dd=!0;owGeo(a.label,c)')&&P.includes('[a.label,c])'),'geocode fallback keyed on [a.label,c], never for neutral labels');
ok(P.includes('owWh&&n.jsxs("a",{href:owWh,')&&P.includes('owG&&n.jsxs("a",{href:owG,'),'both anchors render only when usable');
ok(!P.includes('O(e.label,o,a.label)'),'old label-only Google builder call removed');
ok(R.includes('function OWLL(f,l){const g=OWGL(l,f);return g&&(!g.pin||g.ok)?'),'Request only hands over confirmed pin coordinates');
ok(R.includes('"./PriceStepper-Loc5.js"')&&R.includes('"./SavedPlaces-Loc5.js"'),'fresh module URLs');
console.log('blocks12',p,'pass',f,'fail');process.exit(f?1:0)
