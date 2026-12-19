// WEB6 seeded randomized interleaving. usage: node fuzz6.cjs <store file> [seeds] [firstSeed]
// Modes (all in every seed): 2 tabs sharing localStorage, the SAME intent submitted from both tabs, concurrent resolves (replay and look-only),
// Cancel (selection cleared + server abandon) racing a reserve, new different pick while an older op is unresolved,
// delayed/lost/refused create+receipt+abandon, never-answering calls (deadline), time jumps, storage read failures.
// Server = V6 contract (h6.cjs). Invariants:
//  I1  at most one committed ride per intent.   I2  no committed ride lost: surfaced to a caller or still bound after a drain.
//  I3  no hang: every call settles.             I4  a reserve for intent m never returns a ride of intent n!=m that COMMITTED AFTER it started
//      (a new pick never makes an old op commit / is never silently substituted).
//  I5  nothing commits for an op after its abandon/refusal was recorded.
const {load}=require('./h6.cjs');
const {server}=load(process.argv[2]);
const N=+process.argv[3]||2000,FIRST=+process.argv[4]||1;
const U='u1',K='ow-pdm-op:'+U;
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tick=()=>new Promise(r=>setImmediate(r));
const sel=(W,n)=>({ref:'ref-'+n,until:W.now+60000});
const draft=(W,n)=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(W.now+3e5),note:n,mode:'offer',offer:12000,currency:'COP'});
const stored=W=>{const r=W.data.get(K);try{return r?JSON.parse(r):null}catch{return 'BAD'}};
const intentOfOp=(W,op)=>{const c=W.calls.find(c=>c.b&&c.b.p_op===op&&c.n==='ride_request_create_preferred');return c&&c.b.p_note};
async function one(seed){
 const R=rng(seed),W=server(),tabs=[W.tab({rpcMs:25}),W.tab({rpcMs:25})],pick=a=>a[Math.floor(R()*a.length)];
 const allg=[];const og=W.gate;W.gate=k=>{const g=og(k);allg.push(g);return g};
 const observed=new Set(),done=new Set(),pend=[],viol=[],abandonSeq=new Map();
 const intents=['n0','n1','n2'];
 const markDone=id=>{const op=[...W.committed].find(([o,i])=>i===id)?.[0];const g=op&&intentOfOp(W,op);if(g)done.add(g)};
 const ev=()=>{const k=R();
  if(k<.30){const n=pick(intents),t=pick(tabs);if(done.has(n))return; // the person already saw this ride: they do not send the same trip again
    {const has=[...W.committed.keys()].some(op=>intentOfOp(W,op)===n);const st0=stored(W);const bound=st0&&st0!=='BAD'&&intentOfOp(W,st0.op)===n;if(has&&!bound)return} // committed and no longer pending = it was shown
    W.createMode=pick(['ok','lost','503','refuse','owrefuse']);
    const start=W.seqN;(W.slog=W.slog||[]).push('EV reserve '+n+' tab'+tabs.indexOf(t)+' '+W.createMode);
    pend.push(W.als.run({kind:'reserve',n},()=>t.api.pdmReserve(U,sel(W,n),draft(W,n),'regular',false)).then(id=>{observed.add(id);markDone(id)},()=>{}))}
  else if(k<.50){const t=pick(tabs);(W.slog=W.slog||[]).push('EV resolve');pend.push(t.api.pdmResolve(U,R()<.5?{replay:false}:undefined).then(r=>{if(r&&r.state==='created'){observed.add(r.id);markDone(r.id)}},()=>{}));
    if(R()<.4){const t2=pick(tabs);pend.push(t2.api.pdmResolve(U,R()<.5?{replay:false}:undefined).then(r=>{if(r&&r.state==='created'){observed.add(r.id);markDone(r.id)}},()=>{}))}} // concurrent resolve
  else if(k<.58){const t=pick(tabs);const n=pick(intents);(W.slog=W.slog||[]).push('EV cancel'); // Cancel / Choose from the list
    t.api.pdmSelClear(U);t.api.pdmIntentClear(U);
    pend.push((t.api.pdmAbandon?t.api.pdmAbandon(U):Promise.resolve({state:'none'})).then(r=>{if(r&&r.state==='created'){observed.add(r.id);markDone(r.id)};if(r&&r.state==='clear'){for(const [op,rf] of W.refused)if(!abandonSeq.has(op))abandonSeq.set(op,W.seqN)}},()=>{}))}
  else if(k<.70){W.gate(pick(['receipt','create','abandon']))}
  else if(k<.84){for(const kind of ['receipt','create','abandon']){if(allg.length&&R()<.7){pick(allg).release()}}}
  else if(k<.88){W.hang[pick(['create','receipt','abandon'])]=R()<.5}
  else if(k<.91){W.rflag.throwNext=1+Math.floor(R()*2)}
  else {W.now+=Math.floor(R()*40000)}
 };
 for(let i=0;i<16;i++){ev();for(let j=Math.floor(R()*3);j>0;j--)await tick()}
 // let everything settle: release gates, stop hanging, deadlines fire (25 ms)
 W.hang.create=W.hang.receipt=W.hang.abandon=false;W.rflag.throwNext=0;
 let settled=false;const all=Promise.all(pend).then(()=>{settled=true});
 const t0=Date.now();
 for(let i=0;i<300&&!settled;i++){for(const g of allg)g.release();await tick()}
 while(!settled&&Date.now()-t0<2000){for(const g of allg)g.release();await tick();await new Promise(r=>setTimeout(r,5))}
 if(!settled)viol.push('I3 hang');
 W.createMode='ok';W.receiptMode='ok';
 for(let i=0;i<4;i++){for(const t of tabs){const r=await t.api.pdmResolve(U).catch(()=>null);if(r&&r.state==='created'){observed.add(r.id);markDone(r.id)}}}
 for(const c of W.calls)if(c.n==='ride_request_create_preferred'&&c.by&&c.by.kind==='reserve'){const g=c.b.p_note;if(g!==c.by.n)viol.push('I4 reserve('+c.by.n+') sent the body of '+g)}
 const per=new Map();for(const op of W.committed.keys()){const n=intentOfOp(W,op);per.set(n,(per.get(n)||0)+1)}
 for(const [n,c] of per)if(c>1)viol.push('I1 '+n+' committed '+c);
 const st=stored(W);
 for(const [op,id] of W.committed)if(!observed.has(id)&&!(st&&st!=='BAD'&&st.op===op))viol.push('I2 ride '+id+' committed but never surfaced and binding gone');
 for(const [op,seq] of abandonSeq)if(W.cseq.has(op)&&W.cseq.get(op)>seq)viol.push('I5 op committed after its abandon');
 if(process.env.DBG&&viol.length){console.log('SEED',seed,viol);console.log(W.calls.map(c=>c.n.replace('ride_request_','').replace('create_preferred','CREATE')+' op='+(c.b.p_op||'').slice(0,4)+(c.b.p_note?' '+c.b.p_note:'')+(c.by?' by:'+c.by.n:'')).join('\n'));console.log('storage',(W.slog||[]).join(' | '));console.log('committed',[...W.committed].map(([o,i])=>o.slice(0,4)+'='+i),'refused',[...W.refused.keys()].map(o=>o.slice(0,4)))}
 return viol;
}
(async()=>{let bad=0,first=[],kinds={};for(let s=FIRST;s<FIRST+N;s++){const v=await one(s);if(v.length){bad++;for(const x of v)kinds[x.split(' ')[0]]=(kinds[x.split(' ')[0]]||0)+1;if(first.length<5)first.push({seed:s,v:v.slice(0,3)})}}
 console.log('seeds='+N+' first='+FIRST+' violating='+bad,JSON.stringify(kinds),JSON.stringify(first));process.exitCode=bad?1:0})();
