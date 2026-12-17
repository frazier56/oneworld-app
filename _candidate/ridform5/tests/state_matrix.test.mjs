// Exhaustive reducer/state-table test. Extracts the SHIPPED functions from the built chunks and checks every cell
// against an independent oracle written from the acceptance rules (not from the implementation).
// usage: node state_matrix.test.mjs <Request chunk> <PriceStepper chunk> [--write-matrix out.md]
import fs from 'fs';import vm from 'vm';
const [reqF,psF]=process.argv.slice(2,4);const wi=process.argv.indexOf('--write-matrix');
const req=fs.readFileSync(reqF,'utf8'),ps=fs.readFileSync(psF,'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('missing '+a);return s.slice(i,j)};
const ctx={};vm.createContext(ctx);
if(!req.includes('function owQs(')){console.log('FAIL no per-leg state machine in this build (owQs/owQview absent): the 4 findings and the whole matrix are unguarded');process.exit(1)}
vm.runInContext(cut(req,'function owQs(','function owDK(')+';this.owQs=owQs;this.owQw=owQw;this.owQb=owQb;this.owQview=owQview;',ctx);
let hasLegs=ps.includes('function owLegs(res,n)');
if(hasLegs) vm.runInContext(cut(ps,'function owLegs(','const OWSW')+';this.owLegs=owLegs;',ctx);
let pass=0,fail=[];const ok=(n,c,x)=>{c?pass++:fail.push(n+(x?' :: '+JSON.stringify(x):''))};
// ---- 1. state derivation: hook value x retry flag x active
const vals={undef:void 0,nul:null,ready:{km:5,minutes:12,sec:720},stale:{km:5,minutes:12,sec:720,owStale:true},zeroMin:{km:5,minutes:0},nanMin:{km:5,minutes:NaN},zeroKm:{km:0,minutes:9},absentMin:{km:5}};
const expS=(act,k,rn)=>!act?'idle':k==='nul'?'failed':k==='undef'?(rn>0?'retrying':'pending'):k==='stale'?'stale':k==='ready'?'ready':'unusable';
for(const act of [false,true])for(const rn of [0,1,2])for(const k in vals){const got=ctx.owQs(act,vals[k],rn);ok(`owQs act=${act} rn=${rn} ${k}`,got===expS(act,k,rn),got)}
// ---- 2. view model: oracle
const S7=['idle','pending','retrying','stale','ready','unusable','failed'];
const isReady=s=>s==='ready',isBad=s=>s==='unusable'||s==='failed',isWait=s=>s==='pending'||s==='retrying'||s==='stale';
let cells=[];
for(const act of [false,true])for(const re of [false,true])for(const tight of [false,true])for(const out of S7)for(const ret of S7){
  // states are only reachable as idle when act=false and vice versa
  if((out==='idle')!==!act||(ret==='idle')!==!act)continue;
  const v=ctx.owQview(act,re,tight,out,ret);
  const needOut=act&&!re&&tight&&!isReady(out), needRet=act&&!isReady(ret);
  const o={outMsg:needOut?(isBad(out)?'bad':'wait'):null,retMsg:needRet?(isBad(ret)?'bad':'wait'):null};
  o.block=!!(o.outMsg||o.retMsg);o.outline=o.outMsg==='bad';o.retry=o.outMsg==='bad'||o.retMsg==='bad';o.busy=o.outMsg==='wait'||o.retMsg==='wait';
  o.price=!act?'idle':(o.outMsg==='bad'||o.retMsg==='bad')?'unavailable':o.busy?((out==='stale'||ret==='stale')?'updating':'calculating'):'ready';
  const tag=`act=${act} re=${re} tight=${tight} out=${out} ret=${ret}`;
  for(const kk of Object.keys(o))ok(`view ${tag} ${kk}`,v[kk]===o[kk],{got:v[kk],want:o[kk]});
  // invariants
  ok(`inv retry never while busy-only ${tag}`,!(v.retry&&!v.outline&&v.retMsg!=='bad'));
  ok(`inv aria-busy and Retry never both for same leg ${tag}`,!(v.outMsg==='wait'&&v.outline));
  // ---- 3. Send taps x price modes x double tap (model of oe(): returns when blocked; creates once, busy blocks 2nd tap)
  for(const mode of ['offer','quotes']){
    const view=ctx.owQview(act,re,tight,out,ret);
    let creates=0,busy=false;const tap=()=>{if(busy||view.block)return;creates++;busy=true};
    tap();const afterOne=creates;tap();
    const wantOne=o.block?0:1;
    ok(`send1 ${mode} ${tag}`,afterOne===wantOne,afterOne);ok(`send2(double tap) ${mode} ${tag}`,creates===wantOne,creates);
  }
  cells.push({act,re,tight,out,ret,...o});
}
// ---- 4. Max's four open findings as named cells
const F=(n,c)=>ok('FINDING '+n,c);
F('1 unusable outbound duration, tight window, blocks like pending/unavailable',(()=>{const v=ctx.owQview(true,false,true,'unusable','ready');return v.block&&v.outMsg==='bad'&&v.outline&&v.retry})());
F('2 Retry visible after terminal reverse failure (mode independent)',(()=>{const v=ctx.owQview(true,false,false,'ready','failed');return v.retry&&v.block&&v.retMsg==='bad'})());
F('3 Send blocked while return retry pending',(()=>{const v=ctx.owQview(true,false,false,'ready',ctx.owQs(true,void 0,1));return v.block&&v.busy&&v.retMsg==='wait'&&!v.retry})());
F('4 price row unavailable (never calculating) once return settled failed',ctx.owQview(true,false,false,'ready','failed').price==='unavailable');
// ---- 5. owLegs parser table (Max handoff)
if(hasLegs){const L=(m,d,t)=>({distance:{value:m},...(d===undefined?{}:{duration:{value:d}}),...(t===undefined?{}:{duration_in_traffic:{value:t}})});const R=(...l)=>({routes:[{legs:l}]});
 const cases=[
  ['absent duration',R(L(8000)),1,null],['zero duration',R(L(8000,0,0)),1,null],['negative',R(L(8000,-5)),1,null],['string duration',R(L(8000,'300')),1,null],['NaN',R(L(8000,NaN)),1,null],
  ['zero distance',R(L(0,300)),1,null],['multi-stop one unusable leg',R(L(1000,100),L(2000)),2,null],['leg count mismatch',R(L(1000,100)),2,null],['no routes',{routes:[]},1,null],['null',null,1,null],['n not integer',R(L(1000,100)),undefined,null],
  ['invalid traffic uses ordinary on same leg',R(L(8000,600,0)),1,{sec:600,est:true}],['traffic negative uses ordinary',R(L(8000,600,-3)),1,{sec:600,est:true}],
  ['complete traffic',R(L(8000,600,720)),1,{sec:720,est:undefined}],['base-only multi-stop is estimate',R(L(1000,100),L(2000,200)),2,{sec:300,est:true}],
  ['mixed traffic is estimate',R(L(1000,100,150),L(2000,200)),2,{sec:350,est:true}],['sub-minute leg valid',R(L(300,20)),1,{sec:20,minutes:1,est:true}]];
 for(const[n,res,cnt,want]of cases){const g=ctx.owLegs(res,cnt);if(want===null)ok('owLegs '+n,g===null,g);else ok('owLegs '+n,g&&g.sec===want.sec&&(want.est===undefined?!g.est:g.est===true)&&(want.minutes===undefined||g.minutes===want.minutes)&&g.minutes>0,g)}
}else ok('owLegs has expected-leg-count signature (not present on old build)',false);
if(wi>0){let md='| act | return<=arrival | return within 24h | outbound state | return state | Send blocked | status line (outbound / return) | red outline | Retry visible | aria-busy | price row |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
 for(const c of cells)md+=`| ${c.act?'Return on':'Return off'} | ${c.re} | ${c.tight} | ${c.out} | ${c.ret} | ${c.block?'YES (zero creates)':'no'} | ${c.outMsg||'-'} / ${c.retMsg||'-'} | ${c.outline?'yes':'no'} | ${c.retry?'yes':'no'} | ${c.busy?'true':'false'} | ${c.price} |\n`;
 fs.writeFileSync(process.argv[wi+1],md)}
console.log('PASS',pass,'FAIL',fail.length);fail.slice(0,40).forEach(f=>console.log('  FAIL',f));process.exit(fail.length?1:0);
