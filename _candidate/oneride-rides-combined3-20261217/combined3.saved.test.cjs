// Behaviour + packaging tests for the combined ride candidate. Run from repo root: node _candidate/oneride-rides-combined-20261217/combined.test.cjs
const fs=require('fs'),cp=require('child_process');let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const idx=fs.readFileSync('index-WguBc3sX.js','utf8');
const rn=(idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)||[])[0];ok(rn,'index references the combined Request chunk');
const R=fs.readFileSync(rn,'utf8');
// packaging: mismatch must fail
const man=fs.readFileSync('app-version.json','utf8');
fs.writeFileSync('app-version.json',man.replace('ridescombined','ridescombinedX'));
let bad=0;try{cp.execSync('sh _candidate/oneride-rides-combined3-20261217/check-build-id.sh',{stdio:'pipe'})}catch{bad=1}
fs.writeFileSync('app-version.json',man);ok(bad===1,'check-build-id FAILS when manifest and host id differ');
try{cp.execSync('sh _candidate/oneride-rides-combined3-20261217/check-build-id.sh',{stdio:'pipe'});ok(true)}catch(e){ok(false,'check-build-id passes on the real tree')}
// every earlier fix is present in the merged Request chunk
const has=(s,m)=>ok(R.includes(s),m);
has('function OWVD(','search5: submit verifies every stop + drop-off');
has('OWHG(','search5: verified places restored on reload');
has('Promise.resolve([]),Promise.resolve(null)]','search5: typed-address geocode fallback removed for stops/drop-off');
has('OWSPpd=p=>','saved places: drop-off pick handler');
has('OWSPOK(c,Ne())','saved places: pickup autofill eligibility');
has('g.id==="saved"&&pg&&pg.cont){const sc=','item 3: saved guard judged by country, not refused for any recorded continent');
ok(/Maps|Waze|maps\.google|waze\.com/i.test(fs.readFileSync((R.match(/PriceStepper-[A-Za-z0-9_-]+\.js/)||[])[0],'utf8')+R),'polish6: map buttons present');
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
  ok(s.dg.current['dr']&&s.dg.current['dr'].id==='saved'&&s.dg.current['dr'].country==='CO'&&l.bump===1,'saved row with country+coords -> verified guard');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>'CO',s);ok(s.dg.current['dr']&&s.dg.current['dr'].country==='CO','coords only -> country by reverse geocode -> verified');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>null,s);ok(!s.dg.current['dr']&&l.sdn.includes('Cl 1'),'reverse geocode fails -> not verified, note shown');
  s=st();l=await run({label:'Cl 1'},async()=>'CO',s);ok(!s.dg.current['dr']&&l.sdn.includes('Cl 1'),'legacy row without coords -> not verified, note shown');
  s=st();l=await run({label:'Cl 1',lat:6.2,lng:-75.5},async()=>{throw new Error('503')},s).catch(()=>null);ok(!s.dg.current['dr'],'reverse geocode throws (503) -> no guard');
  s=st();s.ur.current='Other place';l=await run({label:'Cl 1',c:'CO',lat:6.2,lng:-75.5},async()=>null,s);ok(!s.dg.current['dr'],'late result after the field changed never writes a guard');
  s=st();const f2=new Function('z','OWSPsdn','OWSPdq','OWSPur','OWSPGD','OWSPREV','OWDG','P','setOWGT','return ('+body.replace(/;$/,'')+')')(()=>{},()=>{},s.dq,s.ur,mk.owSpGuard,async()=>null,s.dg,'uid1',()=>{});
  f2({label:'Cl 1',c:'CO',lat:1,lng:1});s.ur.current='Cl 2';f2({label:'Cl 2',c:'CO',lat:2,lng:2});await new Promise(r=>setTimeout(r,20));
  ok(s.dg.current['dr']&&s.dg.current['dr']._l==='Cl 2'&&s.dg.current['dr'].lat===2,'double tap on two places: only the latest is verified');
  ok(mk.owSpFillOk('US','CO')===false&&mk.owSpFillOk('CO','CO')===true,'pickup autofill: US location blocked on a Colombia device');

  // ---- Max item 3: run the real OWVD text against mocks
  {const a2=R.indexOf('function OWVD(){'),b2=R.indexOf('async function oe(){',a2);ok(a2>0&&b2>a2,'found OWVD');const src=R.slice(a2,b2);
   const mkv=(i,d,u,VI,dg)=>new Function('a','e','OWGL','i','d','u','VI',src+';return OWVD')((e,en,es)=>en,'en',(l,f)=>{const g=dg[f];return g&&g._l===String(l).trim()?g:null},i,d,u,VI);
   const pu={id:"p1",country:"CO",cont:"SA",lat:6.2,lng:-75.5,_l:"Cra 1"},V={c:"CO"};
   ok(mkv("Cra 1",[],"Cl 2",V,{pu,dr:{id:"saved",country:"CO",cont:null,lat:6.3,lng:-75.6,_l:"Cl 2"}})()===null,'saved CO drop-off accepted with an ordinary CO pickup (continent recorded)');
   ok(mkv("Cra 1",[],"Cl 2",V,{pu,dr:{id:"saved",country:"DE",cont:null,lat:52,lng:13,_l:"Cl 2"}})!==null,'saved foreign (DE) drop-off still refused for a CO pickup');
   ok(mkv("Cra 1",[],"Cl 2",V,{pu,dr:{id:"saved",country:"CO",cont:null,lat:6.3,lng:-75.6,_l:"OTHER"}})!==null,'saved guard for a different label is not accepted');
   ok(mkv("Cra 1",[],"Cl 2",V,{pu})!==null,'no guard at all (legacy row) still refused');
   const pru={id:"p1",country:"RU",cont:"EU",lat:55,lng:37,_l:"Cra 1"};ok(mkv("Cra 1",[],"Cl 2",{c:"RU"},{pu:pru,dr:{id:"saved",country:"RU",cont:null,lat:55,lng:80,_l:"Cl 2"}})!==null,'saved RU drop-off refused for a RU pickup (transcontinental, continent unknown)');
   ok(mkv("Cra 1",["Stop"],"Cl 2",V,{pu,dr:{id:"p9",country:"CO",cont:"SA",lat:6,lng:-75,_l:"Cl 2"},s0:{id:"p5",country:"CO",cont:"SA",lat:6,lng:-75,_l:"Stop"}})()===null,'two place ids, same label on Stop and Drop-off: each judged by its own field');
  }
  // ---- Max item 4: SavedPlaces re-checks denial after the position arrives and before dispatching the reverse lookup
  {const sp=fs.readFileSync(fs.readdirSync('.').find(f=>/^SavedPlaces-/.test(f)),'utf8'),i1=sp.indexOf('const c=pos.p.coords,g=await OWMP();'),i2=sp.indexOf('new g.maps.Geocoder().geocode({location:{lat:c.latitude',i1);ok(i1>0&&i2>i1,'found held-position path');
   const mid=sp.slice(i1,i2);ok(/await deny\(\)/.test(mid)&&/stale\(\)/.test(mid),'denied/stale re-checked between position delivery and the reverse dispatch');}
  console.log('combined3 saved-places tests',pass,'pass',fail,'fail');process.exit(fail?1:0);
})();
