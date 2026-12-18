// PRICING4 block tests. Run from repo root: node _candidate/pricing4/test_pricing4_blocks.mjs
import fs from 'fs';
const s=fs.readFileSync('Request-Pricing6.js','utf8'),sp=fs.readFileSync('SavedPlaces-Loc5.js','utf8'),host=fs.readFileSync('index-WguBc3sX.js','utf8');
let p=0,f=0;const ok=(c,m)=>{c?p++:(f++,console.log('FAIL',m))};
const cut=(src,a,b)=>{const i=src.indexOf(a);if(i<0)throw new Error('missing '+a);const j=src.indexOf(b,i);return src.slice(i,j+b.length)};
// B2: derivation, executed from the shipped source
const owSaneSrc=cut(s,'const owSane=','x;'),qsSrc=cut(s,'function owQs(','function owQw');
const mod=new Function(owSaneSrc+';'+qsSrc.replace(/function owQw$/,'')+';function owQb(st){return st==="failed"||st==="unusable"};return{owSane,owQs,owQb}')();
const good={km:5,minutes:9},bad={km:0,minutes:0},staleBad={km:0,minutes:0,owStale:true},staleGood={km:5,minutes:9,owStale:true};
ok(mod.owSane(good)===good,'valid passes');
ok(mod.owSane(bad)===null,'current malformed result is terminal null');
ok(mod.owSane(staleBad)===undefined,'carried stale invalid is NOT terminal (B2)');
ok(mod.owQs(true,mod.owSane(staleBad),1)==='retrying','after Retry a carried stale invalid reads retrying, not failed (B2)');
ok(mod.owQs(true,mod.owSane(staleBad),0)==='pending','first load carried stale invalid reads pending');
ok(mod.owQs(true,mod.owSane(bad),1)==='failed','current malformed result after retry is failed');
ok(mod.owQs(true,null,1)==='failed'&&mod.owQb('failed'),'current attempt failure re-enables retry');
ok(mod.owQb(mod.owQs(true,mod.owSane(staleBad),1))===false,'retry not offered while the retry is owned');
ok(mod.owQs(true,mod.owSane(staleGood),1)==='stale','stale valid still stale (price hidden, Send held)');
// B2: claim guard (copied expressions from the shipped click handlers)
ok(s.includes('onClick:()=>{const nx=owRn+1;if(OWRCn.current>=nx||!owQb(OWQ1))return;OWRCn.current=nx;owSRn(nx)}'),'one-way retry claims attempt before advancing');
ok(s.includes('if(owQb(OWQo)){const nx=owRn+1;if(OWRCn.current<nx){OWRCn.current=nx;owSRn(nx)}}if(owQb(OWQr)){const nx=owRr+1;if(OWRCr.current<nx){OWRCr.current=nx;owSRr(nx)}}'),'round-trip retry claims each leg separately');
{let rn=0,calls=0,rendered=0;const ref={current:0},click=()=>{const nx=rendered+1;if(ref.current>=nx)return;ref.current=nx;rn=nx;calls++};click();click();click();ok(calls===1&&rn===1,'taps before re-render = one attempt');rendered=rn;click();ok(calls===2,'next deliberate retry after current attempt fails is allowed')}
ok(!/owSRn\(n=>n\+1\)|owSRr\(n=>n\+1\)/.test(s),'no unguarded counter bumps remain');
// B1: marker before consent, prompt in the real price paragraph, no route preview while unconfirmed
ok(s.includes('!OWG&&OWPINU()&&(()=>{const g=OWPINmk();return g?t.jsx(OWSPPIN,{e:e,lat:g.lat,lng:g.lng}):null})(),!OWG&&i&&u&&!OWPINU()&&t.jsx(ye,{'),'standalone marker replaces route preview while pin unconfirmed');
ok(s.includes('children:OWxd>0?W(OWxd,l,!0):OWPM()}')&&s.includes('k==="pin"?a(e,"Confirm the pin to see the price"'),'prompt is in the Suggested-price paragraph (via OWPM)');
ok(s.includes('function OWPINcf(la,ln){')&&s.includes('g.lat!==la||g.lng!==ln){setOWGT(x=>x+1);return}')&&s.includes('onClick:()=>OWPINcf(g.lat,g.lng)'),'confirm only the exact displayed point');
ok(/function OWPINmk\(\)\{[^}]*OWPINL\(\)&&g&&g\.pin&&!g\.ok/.test(s),'marker needs a pinned, unconfirmed point of this scope');
ok(sp.includes('function OWSPPIN(')&&/export\{OWSPPIN,/.test(sp)&&!/DirectionsService|Geocoder|PlacesService|Place\b/.test(cut(sp,'function OWSPPIN(','export{')),'marker component uses no Directions/Geocoder/Places');
ok(s.includes('import{OWSPPIN,OWSPPL,')&&s.includes('from"./SavedPlaces-Loc5.js"'),'Request imports Loc4');
// B4
ok(s.includes('disabled:OWSPg.held||!UN&&(OWPINU()||i.trim().length<3||u.trim().length<3)||'),'Send disabled when required input missing');
ok(s.includes('"Check again","Verificar de nuevo"'),'Check again preserved');
// B3
ok(sp.includes('if(!own()){bail();return}\nif(pm&&pm.state==="denied"){if(man)setS("denied");else bail();return}'),'denied tap shows denied after ownership check');
// host
const rq=[...host.matchAll(/Request-[A-Za-z0-9_]+\.js/g)].map(m=>m[0]);ok(rq.length===2&&rq.every(x=>x==='Request-Pricing6.js'),'host points both refs at Request-Pricing4');
const vh=[...host.matchAll(/Vehicle-[A-Za-z0-9_]+\.js/g)].map(m=>m[0]);ok(vh.length===2&&vh.every(x=>x==='Vehicle-YEEyl0E6.js'),'host keeps PICK6 Vehicle refs');
const man=JSON.parse(fs.readFileSync('app-version.json','utf8'));ok(host.includes('"'+man.buildId+'"')&&man.buildId==='20261218630000-pricing6','host u2 and manifest share one build id');
console.log('pricing4 blocks',p,'pass',f,'fail');process.exit(f?1:0)
