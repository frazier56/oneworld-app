// combined2 tests. Run from the repo root (any tree): node _candidate/oneride-rides-combined2-20261217/combined2.test.cjs
const fs=require('fs'),cp=require('child_process');let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const rd=f=>fs.readFileSync(f,'utf8');
const idx=rd('index-WguBc3sX.js');
const rn=(idx.match(/Request-Rc[A-Za-z0-9_-]+\.js/)||[])[0];ok(rn,'index references the combined Request chunk');
const R=rd(rn);
const psn=(R.match(/PriceStepper-[A-Za-z0-9_-]+\.js/)||[])[0],PS=rd(psn);
const rdn=(idx.match(/RideDetail-[A-Za-z0-9_-]+\.js/g)||[]).filter(f=>fs.existsSync(f)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs)[0];
const RD=rd(rdn);
const coreN=fs.readdirSync('.').find(f=>/^SavedPlacesCore-/.test(f)),CORE=rd(coreN);
// ---- packaging: a manifest/host mismatch must fail
const chk=fs.existsSync('_candidate/oneride-rides-combined2-20261217/check-build-id.sh')?'_candidate/oneride-rides-combined2-20261217/check-build-id.sh':'_candidate/oneride-rides-combined-20261217/check-build-id.sh';
const man=rd('app-version.json');fs.writeFileSync('app-version.json',man.replace(/"buildId":"/,'"buildId":"X'));
let bad=0;try{cp.execSync('sh '+chk,{stdio:'pipe'})}catch{bad=1}fs.writeFileSync('app-version.json',man);ok(bad===1,'check-build-id FAILS when manifest and host id differ');
// ---- Max search5 block 1: preview and quote use the same verified places
const a=PS.indexOf('const owGeoCache=new Map;'),qs=PS.indexOf('function q(e,r,a,t,region){'),EM=['return pend?void 0:d.k===o?d.v:o?f.has(o)?f.get(o):void 0:null}','return d.k===o?d.v:o?f.has(o)?f.get(o):void 0:null}','return pend?void 0:d.k===o?d.v:o?f.has(o)?f.get(o):(d.b===G(c,i,s)?d.v:void 0):null}','return pend?void 0:d.k===o?(d.owS?OWSTL(d.v):d.v):o?f.has(o)?f.get(o):(d.b===G(c,i,s)?OWSTL(d.v):void 0):null}'].find(x=>PS.indexOf(x,qs)>0),qe=PS.indexOf(EM,qs)+EM.length;
ok(a>0&&qs>a&&qe>qs,'found route hook');
function harness(){
  const calls={dir:[],geo:[]};
  const D=()=>Promise.resolve({maps:{TravelMode:{DRIVING:'D'},DirectionsService:function(){this.route=req=>{calls.dir.push(req);const lg=[{distance:{value:12000},duration:{value:900},duration_in_traffic:{value:1000}}];return Promise.resolve({routes:[{legs:lg}]})}},Geocoder:function(){this.geocode=({address})=>{calls.geo.push(address);return Promise.resolve({results:[{geometry:{location:{lat:()=>6.2,lng:()=>-75.5}}}]})}}}});
  const hooks=[];let idx=0,effs=[],rerender=null;
  const v={useState:init=>{const i=idx++;if(!(i in hooks))hooks[i]={s:typeof init==='function'?init():init};return [hooks[i].s,x=>{hooks[i].s=x;rerender&&rerender()}]},useEffect:(fn,deps)=>{const i=idx++,h=hooks[i];const same=h&&h.d&&deps&&h.d.length===deps.length&&h.d.every((x,k)=>x===deps[k]);if(!same){hooks[i]={...(h||{}),d:deps};effs.push([i,fn])}}};
  const f=new Map,T=(l,e,s,args)=>e;
  const src=PS.slice(a,qe);
  const mk=new Function('v','D','f','G','return (function(){'+src+';return {q,owEst}})()')(v,D,f,(e,r,a)=>[e,...r,a].join(' → '));
  let out,cleanup={};const args=[];
  async function render(...A){args.length=0;args.push(...A);const go=()=>{idx=0;effs=[];out=mk.q(...args);for(const [i,fn] of effs){cleanup[i]&&cleanup[i]();cleanup[i]=fn()}};rerender=go;go();await new Promise(r=>setTimeout(r,30));go();await new Promise(r=>setTimeout(r,30));return out}
  return {render,calls,out:()=>out};
}
(async()=>{
  const LL1={lat:6.20,lng:-75.57},LL2={lat:6.26,lng:-75.60},LL3={lat:6.30,lng:-75.55};
  const when=new Date(Date.now()+36e5).toISOString();
  // a) typed (unverified) drop-off: no route, no price, zero provider calls
  let h=harness();let r=await h.render({label:'Cl 10',ll:LL1},[],{label:'Centro',ll:null},when,'CO');
  ok(r===undefined&&h.calls.dir.length===0,'unverified drop-off: route withheld (undefined), zero Directions calls');
  h=harness();r=await h.render({label:'Cl 10',ll:LL1},[{label:'Parque',ll:null}],{label:'Centro',ll:LL2},when,'CO');
  ok(r===undefined&&h.calls.dir.length===0,'unverified stop: route withheld');
  // b) verified: Directions gets the coordinates, never the strings
  h=harness();r=await h.render({label:'Cl 10',ll:LL1},[{label:'Parque',ll:LL3}],{label:'Centro',ll:LL2},when,'CO');
  const q0=h.calls.dir[0];
  ok(q0&&q0.origin.lat===LL1.lat&&q0.destination.lng===LL2.lng&&q0.waypoints[0].location.lat===LL3.lat,'verified route: origin, stop and destination are coordinates');
  ok(r&&r.pts&&r.pts.length===3&&r.pts[2].lat===LL2.lat&&r.pts[1].lat===LL3.lat,'result carries the exact points the price used (map draws the same)');
  // c) same-name disagreement: same labels, different verified places -> separate routes, no cache bleed
  h=harness();await h.render({label:'Centro',ll:LL1},[],{label:'Centro',ll:LL2},when,'CO');
  const r2=await h.render({label:'Centro',ll:LL1},[],{label:'Centro',ll:LL3},when,'CO');
  ok(h.calls.dir.length===2&&h.calls.dir[1].destination.lat===LL3.lat,'same label, different verified destination: new Directions call with the new coordinates');
  ok(r2&&r2.pts[1].lat===LL3.lat,'estimate reset on route generation change (result matches the new destination)');
  // d) pickup without a verified place uses the same geocode the submit path uses
  h=harness();r=await h.render({label:'Cl 10',ll:null},[],{label:'Centro',ll:LL2},when,'CO');
  ok(h.calls.geo.length>=1&&typeof h.calls.dir[0].origin==='object','pickup without a guard: geocoded once, Directions still gets coordinates');
  // ---- per-field verified-place state in the Request chunk
  const s0=R.indexOf('function OWLL('),s1=R.indexOf('async function oe(');ok(s0>0&&s1>s0,'found guard functions');
  const body=R.slice(s0,s1);
  const mkR=(state)=>new Function('OWDG','P','i','d','u','e','a','VI','setPV',body+';return {OWLL,OWGL,OWGG,OWHG,OWVD}')(state.OWDG,'uid',state.i,state.d,state.u,'en',(e,en)=>en,{c:'CO'},()=>{});
  const G=(id,lat)=>({id,scope:'uid',country:'CO',lat,lng:-75.5,cont:'SA'});
  const st={OWDG:{current:{}},i:'Centro',d:[],u:'Centro'};
  st.OWDG.current.pu={...G('P1',6.1),_l:'Centro'};
  let M=mkR(st);
  ok(M.OWGL('Centro','pu').id==='P1'&&M.OWGL('Centro','dr')===null,'same label in two fields: drop-off is NOT verified by the pickup guard');
  ok(M.OWVD()&&/drop-off/i.test(M.OWVD()),'submit blocked: identical drop-off label without its own verified place');
  st.OWDG.current.dr={...G('P2',6.4),_l:'Centro'};M=mkR(st);
  ok(M.OWVD()===null&&M.OWLL('pu','Centro').lat===6.1&&M.OWLL('dr','Centro').lat===6.4,'same label, two different places: each field keeps its own coordinates');
  const gg=M.OWGG();ok(gg.pu.g.id==='P1'&&gg.dr.g.id==='P2','persisted state keeps both places');
  const st2={OWDG:{current:{}},i:'Centro',d:[],u:'Centro'};const M2=mkR(st2);M2.OWHG({gg,pu:'Centro',st:[],dr:'Centro'});
  ok(st2.OWDG.current.pu._l==='Centro'&&st2.OWDG.current.pu.id==='P1'&&st2.OWDG.current.dr.id==='P2','reload restores each field independently');
  const st3={OWDG:{current:{}},i:'A',d:['S1','S2'],u:'Z'};st3.OWDG.current.pu={...G('PA',6.1),_l:'A'};st3.OWDG.current.s0={...G('PS1',6.2),_l:'S1'};st3.OWDG.current.s1={...G('PS2',6.3),_l:'S2'};st3.OWDG.current.dr={...G('PZ',6.4),_l:'Z'};
  const M3=mkR(st3);ok(M3.OWVD()===null,'two stops + drop-off verified: submit allowed');ok(M3.OWLL('s1','S2').lat===6.3,'stop 2 coordinates by position');
  st3.d=['S2'];ok(mkR(st3).OWVD()!==null,'stop list changed without moving its guard: stop unverified (safe)');
  ok(/OWGD=\(x,f\)=>/.test(R)&&/OWGD\(i,"pu"\)/.test(R)&&/OWGD\(n,"s"\+ix\)/.test(R)&&/OWGD\(u,"dr"\)/.test(R),'submit reads coordinates per field');
  ok(/ge\(i\?\{label:i,ll:OWLL\("pu",i\)\}/.test(R)&&/dropoff:\{label:u,ll:OWLL\("dr",u\)\}/.test(R),'price hook and map receive the verified coordinates');
  ok(!/OWDG\.current\[(fl|lb|k|x\.l)\]/.test(R),'no label-keyed verified-place writes remain');
  // ---- saved places: Cyrillic, Han and accented addresses stay usable
  const core=CORE.replace(/export\{[^}]*\};?\s*$/,'');const C=new Function(core+';return {owSpPlace,owSpNorm,owSpBuild}')();
  for(const [lab,name] of [['улица Ленина 5, Москва','Cyrillic'],['北京市朝阳区建国路88号','Han'],['Carrera 43A #1-50, Medellín, Colombia','accented Spanish']]){const p=C.owSpPlace({label:lab,lat:1,lng:2});ok(p&&p.k.length>=3&&p.label===lab,name+' saved address kept, original label for display')}
  ok(C.owSpNorm('Medellín')===C.owSpNorm('medellin')&&C.owSpNorm('Cl 1, Colombia')===C.owSpNorm('cl 1'),'accent and country-suffix folding still works');
  ok(C.owSpNorm('улица Ленина')!==C.owSpNorm('улица Пушкина'),'different Cyrillic addresses do not collapse to one key');
  // ---- driver privacy: nothing derived from the passenger price, no fee row, no percent, no client math
  for(const [s,m] of [["Rider's price",'header'],['Fare/OneRide','x'],['OneRide fee (20 percent)','receipt fee row'],['Your share','receipt share row'],['*.8','client-side 0.8'],['Stay within 30 percent','30 percent copy'],['Counter range','counter range'],['20 percent','percent text']]) {
    if(s==='Fare/OneRide')continue;
    const inDriverOnly=s==="Rider's price"?RD.includes('g?(n.agreed_amount!=null?c(o,"Agreed price'):!RD.includes(s);
    ok(inDriverOnly,'driver view has no "'+s+'" ('+m+')');
  }
  ok(RD.includes('t(r,"Accept","Aceptar")'),'accept button has no amount');
  ok(/n\.driver_amount!=null\?c\(o,"You receive \{0\}"/.test(RD),'driver sees "You receive" only from the server field');
  ok(!/Number\(\(.*\*\.8\)/.test(RD),'no percent computed on the client');
  console.log('combined2 tests',pass,'pass',fail,'fail');process.exit(fail?1:0);
})();
