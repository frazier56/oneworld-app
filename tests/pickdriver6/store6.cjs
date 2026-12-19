// WEB6 hostile store replay = the 31 WEB5 cases (S1-S13) + WEB6 cases H1-H12 (stale/shared state outliving the intent). usage: node store6.cjs <store file>
// Hostile cases first. pdmStore-pdm4 must FAIL the S* race cases; pdmStore-pdm5 must pass all.
// Two "tabs" = two module instances (own memory + own sessionStorage) sharing one localStorage and one server.
const {load}=require('./h6.cjs');
const file=process.argv[2];
const {server,has}=load(file);
const DAY=864e5;
const sel=(W,ref='ref-1')=>({ref,until:W.now+60000});
const draft=(W,o={})=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(W.now+3e5),note:'n',mode:'offer',offer:12000,currency:'COP',...o});
const U='u1',K='ow-pdm-op:'+U;
const go=async(W,T,d,s)=>{try{return{id:await T.api.pdmReserve(U,s||sel(W),d||draft(W),'regular',false)}}catch(e){return{err:e}}};
const cr=W=>W.calls.filter(c=>c.n==='ride_request_create_preferred');
const stored=W=>{const r=W.data.get(K);try{return r?JSON.parse(r):null}catch{return 'BAD'}};
const T=[];const ck=(n,p,d)=>T.push({n,p:!!p,d});
const tick=()=>new Promise(r=>setImmediate(r));
let finished=false;
process.on('exit',c=>{if(!finished){const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+(t.p?'':' '+JSON.stringify(t.d))).join('\n'));console.log('INCOMPLETE (a hostile case never settled = hang = FAIL) pass='+(T.length-bad.length),'fail='+bad.length);process.exitCode=1}});
(async()=>{
 // ---- S1 Max's race: delayed look-only receipt returns after the op was resolved elsewhere and a NEWER lost-reply op exists
 { const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;
   const x1=await T1.api.pdmResolve(U);               // same op resolved + cleared meanwhile
   await go(W,T1,draft(W,{note:'second'}),sel(W,'ref-2'));  // newer intent, lost reply: record Y committed server-side
   const before=stored(W);g.release();const r=await old;const after=stored(W);
   ck('S1a stale look-only receipt does not delete the newer record',before&&after&&after.op===before.op,{before:before&&before.op,after:after&&after.op});
   ck('S1b stale result is superseded (not created, not clear)',r.state==='superseded',{r:r.state});
   await go(W,T1,draft(W,{note:'second'}),sel(W,'ref-2'));
   ck('S1c retry of newer request replays ITS op: 2 committed rides total',W.committed.size===2&&[...new Set(cr(W).map(c=>c.b.p_op))].length===2,{committed:W.committed.size,ops:[...new Set(cr(W).map(c=>c.b.p_op))].length});
 }
 // ---- S2 same, but old resolve was FULL (replay allowed) and the receipt says none, then a newer op appears
 { const W=server();W.createMode='503';const T1=W.tab();await go(W,T1,draft(W));
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U);await g.arrivedP;       // receipt for X in flight
   // another tab concludes X (server had it committed meanwhile), starts Y
   const T2=W.tab();W.createMode='ok';const x=[...W.committed.keys()];
   const rr=await T2.api.pdmResolve(U);
   W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   g.release();const r=await old;
   const n=cr(W).length;
   ck('S2a stale full resolve returns superseded, sends nothing more',r.state==='superseded'&&cr(W).length===n,{r:r.state});
   ck('S2b newer record kept after stale full resolve',stored(W)&&y&&stored(W).op===y.op,{});
 }
 // ---- S3 delayed create SUCCESS: the reply for X arrives after a newer op Y was written (other tab). X result must not clear Y.
 { const W=server();const T1=W.tab(),T2=W.tab();W.createMode='ok';const g=W.gate('create');
   T1.api.pdmSelWrite(U,{ref:'ref-1',until:W.now+60000,name:'n'});T1.api.pdmIntentWrite(U,'n');
   const p=go(W,T1,draft(W));await g.arrivedP;const x=stored(W);
   // another tab: X is committed -> resolve concludes + clears X, then it starts a NEW intent Y (lost reply)
   const rr=await T2.api.pdmResolve(U);W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   // meanwhile in T1 the user made a newer pick
   T1.api.pdmSelWrite(U,{ref:'ref-9',until:W.now+60000,name:'m'});
   g.release();const r=await p;
   ck('S3a delayed create success returns its own ride',r.id==='REQ-0',{r:r.id||String(r.err&&r.err.message)});
   ck('S3b newer stored op kept',stored(W)&&y&&stored(W).op===y.op,{});
   ck('S3c newer selection in the tab kept (only the consumed ref is cleared)',T1.api.pdmSelPeek(U)&&T1.api.pdmSelPeek(U).ref==='ref-9',{sel:T1.api.pdmSelPeek(U)});
 }
 // ---- S4 delayed definite REFUSAL for X while a newer op Y was written by another tab: Y kept
 { const W=server();const T1=W.tab(),T2=W.tab();W.createMode='503';await go(W,T1,draft(W));const x=stored(W);   // X unresolved (uncommitted)
   W.createMode='owrefuse';const g=W.gate('create');const p=T1.api.pdmResolve(U);                  // full resolve: receipt none -> replay create (held)
   await g.arrivedP;
   // other tab discards? simulate: X cleared by another tab through a different conclusive path, then Y written
   W.data.delete(K);W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   g.release();let r;try{r=await p}catch(e){r={err:e}}
   ck('S4a delayed refusal for X leaves newer record Y',stored(W)&&y&&stored(W).op===y.op,{});
   ck('S4b delayed refusal for X is reported as superseded (or the refusal), never as clear over Y',!(r&&r.state==='clear'),{r:r&&r.state});
 }
 // ---- S5 concurrent entry look-only + submit with edited draft (resolve path) in one tab
 { const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);
   const g=W.gate('receipt');const lo=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;
   const sub=await go(W,T1,draft(W,{note:'edited'}));           // submit while look-only in flight: resolves X -> created, opens X
   g.release();const r=await lo;
   ck('S5a submit opened the original ride, one committed ride',sub.id==='REQ-0'&&W.committed.size===1,{sub:sub.id||String(sub.err&&sub.err.message),n:W.committed.size});
   ck('S5b late look-only reports the SAME ride (idempotent) or superseded; never a new create',(r.state==='created'&&r.id==='REQ-0'||r.state==='superseded')&&cr(W).length===1,{r:r.state,creates:cr(W).length});
 }
 // ---- S6 account isolation across tabs
 { const W=server();W.createMode='lost';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));W.data.set('ow-pdm-op:u2','{"keep":1}');
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;await T2.api.pdmResolve(U);g.release();await old;
   ck('S6 other account record untouched',W.data.get('ow-pdm-op:u2')==='{"keep":1}',{});
 }
 // ---- S7 storage becomes unreadable / malformed while a receipt is in flight: preserved, superseded, no clear, no send
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W));const x0=W.data.get(K);
   const g=W.gate('receipt');const p=T1.api.pdmResolve(U);await g.arrivedP;W.rflag.throwAll=true;g.release();const r=await p;W.rflag.throwAll=false;
   ck('S7a unreadable storage at completion: superseded, record preserved',r.state==='superseded'&&W.data.get(K)===x0,{r:r.state});
   const g2=W.gate('receipt');const p2=T1.api.pdmResolve(U);await g2.arrivedP;W.data.set(K,'{bad');g2.release();const r2=await p2;
   ck('S7b malformed at completion: superseded, raw kept',r2.state==='superseded'&&W.data.get(K)==='{bad',{r:r2.state});
 }
 // ---- S8 pdmOpClear needs the op id and compares both bindings
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W));const x=stored(W);
   const a=T1.api.pdmOpClear(U),b=T1.api.pdmOpClear(U,'not-it');
   ck('S8a clear without op or with a different op keeps the record',a===false&&b===false&&stored(W)&&stored(W).op===x.op,{a,b});
   const c=T1.api.pdmOpClear(U,x.op);ck('S8b clear with its own op removes it',c===true&&!W.data.has(K),{c});
   // stored op differs from the page's shadow (other tab rewrote it): even the shadow's own op must not delete the stored one
   const W2=server();W2.createMode='lost';const A=W2.tab(),B=W2.tab();await go(W2,A,draft(W2));const ax=stored(W2);
   W2.data.set(K,JSON.stringify({...ax,op:'other-op'}));
   const e=A.api.pdmOpClear(U,ax.op);ck('S8c shadow says X, stored says Y: nothing cleared',e===false&&stored(W2)&&stored(W2).op==='other-op',{e});
 }
 // ---- S9 reconcile bound to the displayed record
 if(has('pdmReconcileTarget')){ const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);W.now+=15*DAY;const T1b=W.tab();
   const tk=T1b.api.pdmReconcileTarget(U);ck('S9a old unresolved op exposes a reconcile target',typeof tk==='string'&&tk.startsWith('op:'),{tk});
   // a different (newer) record replaces it before the click
   const x=stored(W);W.data.set(K,JSON.stringify({...x,op:'newer-op',at:W.now-DAY*20}));
   const T1c=W.tab();const r=T1c.api.pdmDiscard(U,tk);
   ck('S9b stale reconcile click does not discard the newer record',r===false&&stored(W)&&stored(W).op==='newer-op',{r});
   const tk2=T1c.api.pdmReconcileTarget(U);ck('S9c click with the displayed token discards',T1c.api.pdmDiscard(U,tk2)===true&&!W.data.has(K),{});
   const W3=server();W3.data.set(K,'{bad');const T3=W3.tab();const tm=T3.api.pdmReconcileTarget(U);
   ck('S9d malformed record token; changed raw record not discarded by a stale click',typeof tm==='string'&&(W3.data.set(K,'{other bad'),T3.api.pdmDiscard(U,tm)===false)&&W3.data.get(K)==='{other bad',{tm});
 }
 // ---- S10 conditional selection / intent clear
 { const W=server();const T1=W.tab();T1.api.pdmSelWrite(U,{ref:'a',until:W.now+6e4,name:'n'});T1.api.pdmIntentWrite(U,'n');
   T1.api.pdmSelClear(U,'b');ck('S10a selection with another ref survives a clear for ref b',!!T1.api.pdmSelPeek(U),{});
   T1.api.pdmSelClear(U,'a');ck('S10b matching ref cleared',!T1.api.pdmSelPeek(U),{});
   const at=T1.api.pdmIntentPeek(U).at;T1.api.pdmIntentClear(U,at-1);ck('S10c newer intent survives older clear',!!T1.api.pdmIntentPeek(U),{});
   T1.api.pdmIntentClear(U,at);ck('S10d intent at/before the cutoff cleared',!T1.api.pdmIntentPeek(U),{});
   T1.api.pdmSelWrite(U,{ref:'a',until:W.now+6e4,name:'n'});T1.api.pdmSelClear(U);ck('S10e unconditional clear still clears (explicit choices)',!T1.api.pdmSelPeek(U),{});
 }
 // ---- S11 resolve awaited inside reserve, then another tab wrote a newer record: never write over it
 { const W=server();W.createMode='503';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));   // X unresolved, uncommitted
   W.createMode='refuse';const g=W.gate(has('pdmAbandon')?'abandon':'create');   // WEB6: a new pick abandons X on the server (held); WEB5: replay of X refused (held)
   const p=go(W,T1,draft(W,{note:'edited'}),sel(W,'ref-2'));await g.arrivedP;
   W.data.delete(K);W.createMode='lost';await go(W,T2,draft(W,{note:'third'}),sel(W,'ref-3'));const y=stored(W);
   const n0=cr(W).length;g.release();const r=await p;
   ck('S11a newer record from another tab kept, edited draft not sent over it',stored(W)&&y&&stored(W).op===y.op&&cr(W).length===n0&&r.err&&r.err.owPdmPending,{why:r.err&&r.err.owPdmPending,added:cr(W).length-n0});
 }
 // ---- S13 two tabs replay the SAME op at once: server is idempotent per op, both get the same ride, one committed
 { const W=server();W.createMode='503';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));W.createMode='ok';
   const [a,b]=await Promise.all([T1.api.pdmResolve(U),T2.api.pdmResolve(U)]);
   ck('S13 same op resolved from two tabs: one committed ride, same id both, record gone',W.committed.size===1&&a.state==='created'&&b.state==='created'&&a.id===b.id&&!W.data.has(K),{a:a.state,b:b.state,n:W.committed.size});
 }
 // ---- S12 unchanged behaviours replayed: reserve success clears its own sel/intent; refusal clears only its own op
 { const W=server();const T1=W.tab();T1.api.pdmSelWrite(U,{ref:'ref-1',until:W.now+6e4,name:'n'});T1.api.pdmIntentWrite(U,'n');const r=await go(W,T1,draft(W));
   ck('S12a success: ride, op cleared, selection+intent consumed',r.id==='REQ-0'&&!W.data.has(K)&&!T1.api.pdmSelPeek(U)&&!T1.api.pdmIntentPeek(U),{});
   const W2=server();W2.createMode='refuse';const T2=W2.tab();const r2=await go(W2,T2,draft(W2));ck('S12b definite refusal clears own op, owPdm',!W2.data.has(K)&&r2.err&&r2.err.owPdm==='gone',{});
 }
 // ================= WEB6 hostile cases (stale or shared state outliving the intent it belonged to) =================
 const settle=(p,ms=700)=>Promise.race([p.then(v=>({v}),e=>({e})),new Promise(r=>setTimeout(()=>r({hang:true}),ms))]);
 const where=(W,lab)=>cr(W).filter(c=>c.b.p_dropoff&&c.b.p_dropoff.label===lab);
 // ---- H1 no hang protection: a create that never answers must not wedge the account; same op retried; no duplicate
 { const W=server();const T1=W.tab({rpcMs:80});W.hang.create=true;
   const r1=await settle(T1.api.pdmReserve(U,sel(W),draft(W),'regular',false));
   ck('H1a never-answering create settles (timeout) instead of hanging',!r1.hang&&r1.e&&(r1.e.code==='PDMTIMEOUT'||r1.e.owPdmPending),{r1:r1.hang?'HANG':(r1.e&&r1.e.code)});
   const x=stored(W);ck('H1b the op record is kept (unknown outcome)',!!(x&&x.op),{});
   W.hang.create=false;const r2=await settle(T1.api.pdmReserve(U,sel(W),draft(W),'regular',false));
   ck('H1c retry reuses the SAME op, shows the ride that did commit, no duplicate',!r2.hang&&r2.v==='REQ-0'&&W.committed.size===1&&new Set(cr(W).map(c=>c.b.p_op)).size===1,{r2:r2.hang?'HANG':(r2.v||String(r2.e&&r2.e.message)),n:W.committed.size,ops:new Set(cr(W).map(c=>c.b.p_op)).size});
 }
 // ---- H1d a stalled receipt does not block a new draft forever
 { const W=server();W.createMode='503';const T1=W.tab({rpcMs:80});await go(W,T1,draft(W,{dropoff:{label:'Airport',lat:5,lng:6}}),sel(W,'refA'));
   W.hang.receipt=true;W.createMode='ok';
   const r1=await settle(T1.api.pdmReserve(U,sel(W,'refB'),draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),'regular',false));
   ck('H1d stalled receipt settles with "pending"; nothing sent',!r1.hang&&r1.e&&r1.e.owPdmPending&&where(W,'Mall').length===0,{r1:r1.hang?'HANG':(r1.e&&r1.e.code)});
   W.hang.receipt=false;const r2=await settle(T1.api.pdmReserve(U,sel(W,'refB'),draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),'regular',false));
   ck('H1e after the stall the new draft goes through',!r2.hang&&typeof r2.v==='string'&&where(W,'Mall').length===1,{r2:r2.hang?'HANG':(r2.v||String(r2.e&&r2.e.message))});
 }
 // ---- H1f every call has a deadline: abandon and look-only resolve too
 { const W=server();W.createMode='503';const T1=W.tab({rpcMs:80});await go(W,T1,draft(W));
   W.hang.abandon=true;const a=await settle(T1.api.pdmAbandon?T1.api.pdmAbandon(U):Promise.resolve());
   W.hang.abandon=false;W.hang.receipt=true;const b=await settle(T1.api.pdmResolve(U,{replay:false}));
   ck('H1f abandon and resolve both settle under a stalled server',!a.hang&&!b.hang&&!!stored(W),{a:a.hang,b:b.hang});
 }
 // ---- H2 stale shadow copy in a second tab
 { const W=server();W.createMode='lost';const A=W.tab(),B=W.tab();await go(W,A,draft(W,{note:'old'}),sel(W,'ref-old'));
   const seen=B.api.pdmPending(U);                              // B caches the record
   await A.api.pdmResolve(U);                                  // A resolves it (created) and clears storage
   W.createMode='ok';const r=await go(W,B,draft(W,{note:'new'}),sel(W,'ref-new'));
   ck('H2a B sends the NEW request and gets the NEW ride, not the old receipt',seen&&r.id==='REQ-1'&&W.committed.size===2,{r:r.id||String(r.err&&r.err.message),n:W.committed.size});
   ck('H2b the new request was actually sent with the new ref',cr(W).some(c=>c.b.p_ref==='ref-new'),{});
   ck('H2c pdmPending reads storage only (empty storage = nothing pending)',!B.api.pdmPending(U),{});
 }
 // ---- H3 a clear never removes a record that is no longer that op (other tab replaced it), incl. after a refusal
 { const W=server();W.createMode='503';const A=W.tab(),B=W.tab();await go(W,A,draft(W,{note:'x'}),sel(W,'ref-x'));const x=stored(W);
   W.createMode='owrefuse';const g=W.gate(has('pdmAbandon')?'abandon':'create');const p=A.api.pdmResolve(U);await g.arrivedP;            // A: refusal received, confirmation in flight
   W.data.delete(K);W.createMode='lost';await go(W,B,draft(W,{note:'y'}),sel(W,'ref-y'));const y=stored(W);   // B starts its own newer op Y (lost reply)
   g.release();const r=await settle(p);
   ck('H3a A\'s late refusal for X does not clear B\'s newer op Y',stored(W)&&y&&stored(W).op===y.op,{});
   const C=W.tab();W.createMode='ok';const rr=await C.api.pdmResolve(U);
   ck('H3b after a reload the committed ride Y is recoverable',rr.state==='created'&&rr.id===W.committed.get(y.op),{rr:rr.state});
 }
 // ---- H4 abandoned pick replayed
 { const W=server();W.createMode='503';const T1=W.tab();const dA=draft(W,{dropoff:{label:'Airport',lat:5,lng:6}});
   T1.api.pdmSelWrite(U,{ref:'refA',until:W.now+60000,name:'A'});T1.api.pdmIntentWrite(U,'A');await go(W,T1,dA,sel(W,'refA'));
   T1.api.pdmSelClear(U);T1.api.pdmIntentClear(U);                         // Cancel / "Choose from the list": selection + intent cleared, op record kept
   W.createMode='ok';const r=await go(W,T1,draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),sel(W,'refB'));
   ck('H4a Mall is sent, Airport is never committed',where(W,'Airport').filter(c=>W.committed.has(c.b.p_op)).length===0&&where(W,'Mall').length===1&&typeof r.id==='string',{airportCommitted:where(W,'Airport').length,mall:where(W,'Mall').length,r:r.id||String(r.err&&r.err.message)});
   const opA=cr(W)[0].b.p_op;
   const late=await W.sb.rpc('ride_request_create_preferred',cr(W)[0].b);
   ck('H4b a late replay of the abandoned op is refused by the server (cannot commit)',!W.committed.has(opA)&&late.data&&late.data[0]&&late.data[0].ok===false,{late:JSON.stringify(late)});
 }
 // ---- H4c the old pick DID commit (lost reply): a new different intent shows THAT ride and sends nothing new
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W,{dropoff:{label:'Airport',lat:5,lng:6}}),sel(W,'refA'));
   T1.api.pdmSelClear(U);T1.api.pdmIntentClear(U);const n0=cr(W).length;
   W.createMode='ok';const r=await go(W,T1,draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),sel(W,'refB'));
   ck('H4c committed old ride is shown, Mall not created',r.id==='REQ-0'&&cr(W).length===n0&&where(W,'Mall').length===0&&W.committed.size===1,{r:r.id||String(r.err&&r.err.message),n:cr(W).length-n0});
 }
 // ---- H4d the old op cannot be abandoned (server unreachable): nothing new is sent, nothing is replayed
 { const W=server();W.createMode='503';const T1=W.tab({rpcMs:80});await go(W,T1,draft(W,{dropoff:{label:'Airport',lat:5,lng:6}}),sel(W,'refA'));
   W.hang.abandon=true;W.createMode='ok';const n0=cr(W).length;
   const r=await settle(T1.api.pdmReserve(U,sel(W,'refB'),draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),'regular',false));
   ck('H4d unconfirmed abandon: pending, no create sent (neither Airport nor Mall)',!r.hang&&r.e&&r.e.owPdmPending&&cr(W).length===n0,{r:r.hang?'HANG':(r.e&&r.e.code),sent:cr(W).length-n0});
 }
 // ---- H5 Cancel = abandon on the server
 if(has('pdmAbandon')){ const W=server();W.createMode='503';const T1=W.tab();await go(W,T1,draft(W));const x=stored(W);
   const a=await T1.api.pdmAbandon(U);
   ck('H5a Cancel abandons: record gone, server recorded the refusal',a.state==='clear'&&!stored(W)&&W.refused.has(x.op),{a:a.state});
   const W2=server();W2.createMode='lost';const T2=W2.tab();await go(W2,T2,draft(W2));const a2=await T2.api.pdmAbandon(U);
   ck('H5b Cancel after it committed returns that ride',a2.state==='created'&&a2.id==='REQ-0',{a2:a2.state});
 }
 // ---- H6 inflight is keyed by intent: a different intent never receives another intent's outcome
 { const W=server();W.createMode='ok';const T1=W.tab();const g=W.gate('create');
   const pA=T1.api.pdmReserve(U,sel(W,'refA'),draft(W,{dropoff:{label:'Airport',lat:5,lng:6}}),'regular',false);await g.arrivedP;
   const rB=await settle(T1.api.pdmReserve(U,sel(W,'refB'),draft(W,{dropoff:{label:'Mall',lat:7,lng:8}}),'regular',false));
   const dupP=settle(T1.api.pdmReserve(U,sel(W,'refA'),draft(W,{dropoff:{label:'Airport',lat:5,lng:6}}),'regular',false),2000); // double tap of A
   g.release();const a=await settle(pA);const dup=await dupP;
   ck('H6a different intent in flight gets "pending", not the other ride',!rB.hang&&rB.e&&rB.e.owPdmPending&&where(W,'Mall').length===0,{rB:rB.v||String(rB.e&&rB.e.message)});
   ck('H6b double tap of the SAME request shares one outcome',!dup.hang&&dup.v&&dup.v===a.v&&W.committed.size===1,{dup:dup.v,a:a.v});
 }
 // ---- H7 exception-style refusal (rolled back, unrecorded by the server) is made final before the record is dropped
 { const W=server();W.createMode='owrefuse';const T1=W.tab();const r=await go(W,T1,draft(W));const op=cr(W)[0].b.p_op;
   ck('H7a refusal reaches the person with its own wording',r.err&&r.err.owDef===true,{});
   ck('H7b the op is final on the server (recorded) and gone locally',W.refused.has(op)&&!stored(W),{rec:W.refused.has(op),stored:!!stored(W)});
   W.createMode='ok';const late=await W.sb.rpc('ride_request_create_preferred',cr(W)[0].b);
   ck('H7c the refused op can never commit later',!W.committed.has(op)&&late.data&&late.data[0]&&late.data[0].ok===false,{});
 }
 // ---- H8 receipt "refused" is terminal for that op
 { const W=server();W.createMode='503';const T1=W.tab();await go(W,T1,draft(W));const x=stored(W);W.refused.set(x.op,{reason:'driver_unavailable',ret:{data:[{ok:false,reason:'driver_unavailable'}]}});
   const r=await T1.api.pdmResolve(U).catch(()=>({state:'err'}));ck('H8 recorded refusal seen by receipt: cleared, nothing sent again',r.state==='clear'&&!stored(W)&&cr(W).length===1,{r:r.state});
 }
 // ---- H9 mid-create unmount: the create result still reaches the caller; a second look finds no leftover record
 { const W=server();const T1=W.tab();const g=W.gate('create');const p=T1.api.pdmReserve(U,sel(W),draft(W),'regular',false);await g.arrivedP;
   g.release();const r=await settle(p);ck('H9 landed ride returned even though the page may be gone (store never drops it)',r.v==='REQ-0'&&!stored(W),{r:r.v});
 }

 // ---- H10 an op older than the receipt retention is never abandoned or replayed automatically (its receipt may be gone)
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W),sel(W,'refA'));W.now+=15*DAY;const T2=W.tab();const n0=W.calls.length;W.createMode='ok';
   const r=await settle(T2.api.pdmReserve(U,sel(W,'refB'),draft(W,{note:'second'}),'regular',false));
   const a=T2.api.pdmAbandon?await settle(T2.api.pdmAbandon(U)):{e:{owPdmPending:1}};
   ck('H10 aged op: pending "reconcile", no abandon, no create, record kept',r.e&&r.e.owPdmPending&&a.e&&a.e.owPdmPending&&W.calls.slice(n0).every(c=>c.n==='ride_request_op_receipt'||false)&&!!stored(W)&&W.refused.size===0,{calls:W.calls.slice(n0).map(c=>c.n)});
 }

 finished=true;const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+(t.p?'':' '+JSON.stringify(t.d))).join('\n'));console.log('SUMMARY',file.split('/').pop(),'pass='+(T.length-bad.length),'fail='+bad.length);process.exit(bad.length?1:0);
})().catch(e=>{console.error('HARNESS ERROR',e);process.exit(2)});
