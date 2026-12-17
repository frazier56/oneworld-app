// Behaviour + packaging tests for the combined ride candidate. Run from repo root: node _candidate/oneride-rides-combined-20261217/combined.test.cjs
const fs=require('fs'),cp=require('child_process');let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const idx=fs.readFileSync('index-WguBc3sX.js','utf8');
const rn=(idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)||[])[0];ok(rn,'index references the combined Request chunk');
const R=fs.readFileSync(rn,'utf8');
// packaging: mismatch must fail
const man=fs.readFileSync('app-version.json','utf8');
fs.writeFileSync('app-version.json',man.replace('ridescombined','ridescombinedX'));
let bad=0;try{cp.execSync('sh _candidate/oneride-rides-combined-20261217/check-build-id.sh',{stdio:'pipe'})}catch{bad=1}
fs.writeFileSync('app-version.json',man);ok(bad===1,'check-build-id FAILS when manifest and host id differ');
try{cp.execSync('sh _candidate/oneride-rides-combined-20261217/check-build-id.sh',{stdio:'pipe'});ok(true)}catch(e){ok(false,'check-build-id passes on the real tree')}
// every earlier fix is present in the merged Request chunk
const has=(s,m)=>ok(R.includes(s),m);
has('function OWVD(','search5: submit verifies every stop + drop-off');
has('OWHG(','search5: verified places restored on reload');
has('Promise.resolve([]),Promise.resolve(null)]','search5: typed-address geocode fallback removed for stops/drop-off');
has('OWSPpd=p=>','saved places: drop-off pick handler');
has('OWSPOK(c,Ne())','saved places: pickup autofill eligibility');
has('g.id==="saved"&&pg&&pg.cont','saved places: saved guard cannot satisfy a transcontinental pickup');
ok(/Maps|Waze|maps\.google|waze\.com/i.test(fs.readFileSync('PriceStepper-3i8ksXpa.js','utf8')+R),'polish6: map buttons present');
ok(!/driver receives|You receive|fee_rate|platform_fee/.test(R),'privacy: no payout/fee wording in the Request chunk');
// ---- behaviour: run the real saved drop-off handler text against mocks
const core=fs.readFileSync(fs.readdirSync('.').find(f=>/^SavedPlacesCore-/.test(f)),'utf8').replace(/export\{[^}]*\};?\s*$/,'');
const mk=new Function(core+';return {owSpGuard,owSpFillOk}')();
const a=R.indexOf('OWSPpd=p=>{'),b=R.indexOf('OWSPur.current=u.trim();',a);ok(a>0&&b>a,'found drop-off handler');
const body=R.slice(a,b).replace(/^OWSPpd=/,'');
function run(p,rev,state){
  const log={sdn:[],z:[],g:null,bump:0};
  const f=new Function('z','OWSPsdn','OWSPdq','OWSPur','OWSPGD','OWSPREV','OWDG','P','setOWGT','return ('+body.replace(/;$/,'')+')')(
    v=>log.z.push(v),v=>log.sdn.push(v),state.dq,state.ur,mk.owSpGuard,rev,state.dg,'uid1',()=>log.bump++);
  f(p);return new Promise(r=>setTimeout(()=>r(log),20));
}
(async()=>{
  const st=()=>({dq:{current:0},ur:{current:'Cl 1'},dg:{current:{}}});
  let s=st(),l=await run({label:'Cl 1',c:'CO',lat:6.2,lng:-75.5},async()=>null,s);
  ok(s.dg.current['Cl 1']&&s.dg.current['Cl 1'].id==='saved'&&s.dg.current['Cl 1'].country==='CO'&&l.bump===1,'saved row with country+coords -> verified guard');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>'CO',s);ok(s.dg.current['Cl 1']&&s.dg.current['Cl 1'].country==='CO','coords only -> country by reverse geocode -> verified');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>null,s);ok(!s.dg.current['Cl 1']&&l.sdn.includes('Cl 1'),'reverse geocode fails -> not verified, note shown');
  s=st();l=await run({label:'Cl 1'},async()=>'CO',s);ok(!s.dg.current['Cl 1']&&l.sdn.includes('Cl 1'),'legacy row without coords -> not verified, note shown');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>{throw new Error('503')},s).catch(()=>null);ok(!s.dg.current['Cl 1'],'reverse geocode throws (503) -> no guard');
  s=st();s.ur.current='Other place';l=await run({label:'Cl 1',c:'CO',lat:6.2,lng:-75.5},async()=>null,s);ok(!s.dg.current['Cl 1'],'late result after the field changed never writes a guard');
  s=st();const f2=new Function('z','OWSPsdn','OWSPdq','OWSPur','OWSPGD','OWSPREV','OWDG','P','setOWGT','return ('+body.replace(/;$/,'')+')')(()=>{},()=>{},s.dq,s.ur,mk.owSpGuard,async()=>null,s.dg,'uid1',()=>{});
  f2({label:'Cl 1',c:'CO',lat:1,lng:1});s.ur.current='Cl 2';f2({label:'Cl 2',c:'CO',lat:2,lng:2});await new Promise(r=>setTimeout(r,20));
  ok(!s.dg.current['Cl 1']&&s.dg.current['Cl 2'],'double tap on two places: only the latest is verified');
  ok(mk.owSpFillOk('US','CO')===false&&mk.owSpFillOk('CO','CO')===true,'pickup autofill: US location blocked on a Colombia device');
  console.log('combined tests',pass,'pass',fail,'fail');process.exit(fail?1:0);
})();
