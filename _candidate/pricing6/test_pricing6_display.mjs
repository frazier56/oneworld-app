import fs from 'fs';
const s=fs.readFileSync('Request-Pricing6.js','utf8');let P=0,F=0;const ok=(c,m)=>{c?P++:(F++,console.log('FAIL',m))};
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('anchor '+a);return s.slice(i,j)};
const fns=cut('function OWUPD(){','function OWWAIT(){')+cut('function OWQV(o){','function R')+cut('/*RF5 quote state machine*/','function owDK');
// helper: evaluate shipped functions against a scope
function mk(sc){const names=['e','RT','LG','S','OWRS','i','u','x','p','owRn','OWQV8','OWOP','OWOP2','OWp2','OWPINU','a'];
 const body=fns+';return{OWPSk,OWRDY,OWDS,OWLGW,OWPM,OWQV}';
 return new Function(...names,body)(...names.map(n=>sc[n]))}
const a=(e,en,es)=>e==='en'?en:es;
const rdy={km:17.7,minutes:22,sec:1320};
const OWCB=[{c:'regular',l:0}];
function sc(o){const base={e:'en',RT:!1,LG:!1,S:rdy,OWRS:null,i:'El Poblado',u:'Aeropuerto',x:29000,p:29000,owRn:0,OWOP:[{c:'regular',l:0,p:29000}],OWOP2:[],OWp2:null,OWPINU:()=>!1,a};
 const r={...base,...o};
 // OWQV8 as shipped
 const owQs=new Function(cut('function owQs(','function owQw')+';return owQs')();
 return r}
function st(o){const r=sc(o);const q=new Function(cut('function owQs(','function owDK')+';return{owQs,owQw,owQb,owQview}')();
 const act=r.RT&&!r.LG?!!(r.i.trim()&&r.u.trim()&&!r.OWPINU()):!1,one=!r.RT&&!r.LG&&!r.OWPINU()&&r.i.trim().length>=3&&r.u.trim().length>=3;
 const Qo=q.owQs(act,r.S,r.owRn),Qr=q.owQs(act,r.OWRS,0);r.OWQV8=q.owQview(act,!1,!1,Qo,Qr);
 const f=mk(r);const xd=f.OWDS()==='ready'?r.x:0;return{f,xd,r,one,Q1:q.owQs(one,r.S,r.owRn)}}
// 1 current ready
let t=st({});ok(t.f.OWDS()==='ready'&&t.xd===29000,'ready shows amount');ok(t.f.OWQV({c:'regular',l:0})===29000,'ready class price shown');
// 2 same-shape stale (only time changed): old quote carried as stale, x keeps prior amount
t=st({S:{...rdy,owStale:!0}});ok(t.f.OWDS()==='upd'&&t.xd===0,'stale same-shape: updating, amount hidden');ok(t.f.OWPM()==='Updating…','stale text is Updating (EN)');
ok(st({S:{...rdy,owStale:!0},e:'es'}).f.OWPM()==='Actualizando…','stale text es-CO');ok(t.f.OWQV({c:'regular',l:0})===null,'stale class price hidden');ok(t.Q1==='stale'&&t.Q1!=='ready','Send gate sees stale (disabled)');
// twice
t=st({S:{...rdy,owStale:!0},x:29000,p:31000});ok(t.xd===0,'second change still hidden');
// 3 changed shape, no old quote
t=st({S:void 0,x:29000,p:null});ok(t.f.OWDS()==='calc'&&t.xd===0&&t.f.OWPM()==='Calculating…','changed shape no quote: Calculating, amount hidden');
t=st({S:void 0,x:0,p:null,owRn:1});ok(t.f.OWDS()==='calc'&&t.xd===0,'retrying: Calculating');
// 4 terminal failure
t=st({S:null,x:29000,p:null});ok(t.f.OWDS()==='bad'&&t.xd===0&&t.f.OWPM()==='Price unavailable','terminal: unavailable');
t=st({S:{km:0,minutes:0},x:29000});ok(t.f.OWDS()==='bad'&&t.xd===0,'unusable quote: unavailable');
// 5 unresolved pin / missing address
t=st({OWPINU:()=>!0});ok(t.f.OWDS()==='pin'&&t.xd===0&&/Confirm the pin/.test(t.f.OWPM()),'pin prompt');
t=st({u:'',x:29000});ok(t.f.OWDS()==='add'&&t.xd===0,'missing address prompt');
// 6 ready but amount lags one render
t=st({x:29000,p:31000});ok(t.f.OWDS()==='calc'&&t.xd===0,'x lagging p: no stale amount for a frame');
// 7 round trip
t=st({RT:!0,OWRS:rdy});ok(t.f.OWDS()==='ready'&&t.xd===29000,'RT both ready shows');
t=st({RT:!0,OWRS:{...rdy,owStale:!0}});ok(t.f.OWDS()==='upd'&&t.xd===0,'RT stale return hides');
t=st({RT:!0,S:{...rdy,owStale:!0},OWRS:rdy});ok(t.f.OWDS()==='upd'&&t.xd===0,'RT stale outbound hides');
t=st({RT:!0,OWRS:null});ok(t.f.OWDS()==='bad'&&t.xd===0,'RT return failed: unavailable');
t=st({RT:!0,OWRS:void 0});ok(t.f.OWDS()==='calc'&&t.xd===0,'RT return pending: Calculating');
// 8 return leg (LG) stale
t=st({LG:!0,S:{...rdy,owStale:!0}});ok(t.f.OWLGW()===!0&&t.f.OWDS()==='upd'&&t.xd===0,'LG stale: guard and Updating');
t=st({LG:!0});ok(t.f.OWLGW()===!1&&t.f.OWDS()==='ready','LG ready: not guarded');
// source anchors
ok(!/children:x>0\?W\(x,l,!0\):OWPM\(\)/.test(s),'no amount-first branch left');
ok(s.includes('x=Number(L),OWxd=OWDS()==="ready"?x:0'),'one display decision derived before amount');
ok(!/(?<![\w.])x>0&&(OWFX|OWUSDf|OWCTf\(\)&&t\.jsxs\("p",\{"data-ow":"ride-car-basis"|t\.jsx\("p",\{"data-ow":"ride-counter-note")/.test(s),'fx/usd/basis/counter note use OWxd');
ok(s.includes('"data-empty":OWDS()==="ready"||OWDS()==="calc"||OWDS()==="upd"?void 0:"1"'),'data-empty uses display state');
ok(s.includes('(OWxd>0?" ow-pr-amt":"")'),'amount style uses display state');
ok(s.includes('||!UN&&OWLGW()||'),'Send disabled for stale LG');ok(s.includes('OWQGr.current||OWLGW()||!P'),'oe guard LG');ok(s.includes('OWQGr.current||OWLGW()||OWQ1r.current!=="ready"'),'create guard LG');
ok(s.includes('disabled:OWSPg.held||'),'Send held guard kept');ok(s.includes('"data-ow":"ride-quote-retry"')&&s.includes('"data-ow":"ride-rt-retry"'),'Retry owners kept');
ok(s.includes('owRTtotal(OWxd,OWp2)'),'round-trip total gated');
console.log('display',P,'pass',F,'fail');process.exit(F?1:0);
