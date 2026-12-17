const fs=require('fs');const s=fs.readFileSync('../../index-WguBc3sX.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
// old helper tests still apply (owSign/owImgErr unchanged)
const a=s.indexOf('const owPubRe='),b=s.indexOf('function owRecon(');const helper=s.slice(a,b);
const mkC=(calls)=>({storage:{from:bk=>({createSignedUrls:async(n)=>{calls.push(['sign',bk,n]);return{data:n.map(x=>({path:x,signedUrl:'https://x/sign/'+x})),error:null}}})},auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}})},functions:{invoke:async(n,{body})=>{calls.push(['fn',n,body]);return{data:{},error:null}}}});
const base='https://x.supabase.co/storage/v1/object/public/media/';
(async()=>{
 let calls=[];const f=new Function('C','document',helper+';return {owSign}');const r=f(mkC(calls),{addEventListener(){}});
 let out=await r.owSign([{id:'p',visibility:'private',media_url:base+'u1/b.webp',thumbnail_url:null,items:[]}]);ok(out[0].media_url.includes('/sign/u1/b.webp'),'owSign still signs hidden posts');
 // jE scope: extract jE and run with fake location
 const js=s.indexOf('function owRecon('),je=s.indexOf('async function _E(');const jsrc=s.slice(js,je);
 async function runJE(path,uid,own,ss){const calls=[];const C={auth:{getSession:async()=>({data:{session:{user:{id:uid}}}})},functions:{invoke:async(n,{body})=>{calls.push(['fn',body.action]);return{data:{},error:null}}},from:(t)=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,in:()=>q,then:(res)=>res({data:t==='media_posts'?[{id:'p1',visibility:'private',media_url:base+'u1/b.webp',thumbnail_url:null}]:[],error:null})};return q}};
  const signs=[];C.storage={from:()=>({createSignedUrls:async(n)=>{signs.push(n);return{data:n.map(x=>({path:x,signedUrl:'S'+x})),error:null}}})};
  const F=new Function('C','location','window','sessionStorage','IB','LB','RB',helper+jsrc+';return jE');const g=F(C,{pathname:path},{},ss||mkSS(),'*','*',(p,i)=>p.map(x=>({...x,items:i})));const o=own===undefined?await g('u1'):await g('u1',500,own);await new Promise(r=>setTimeout(r,20));return{o,calls,signs}}
 const mkSS=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
 let x=await runJE('/onesocial/profile','u1',true);ok(x.signs.length===1,'profile route: owner hidden path signed');ok(x.calls.some(c=>c[1]==='reconcile'),'profile route: reconcile fired once for owner');
 x=await runJE('/onesocial/event/abc','u1',true);ok(x.signs.length===0,'EVENT landing: NO hidden-path signing');ok(!x.calls.length,'EVENT landing: no reconcile call');
 x=await runJE('/p/u1','other',true);ok(!x.calls.length,'someone else viewing: no reconcile');
 x=await runJE('/events/p/u1','u1',true);ok(x.signs.length===0&&!x.calls.length,'/events/p/<id> owner: NO hidden-path signing, NO reconcile');
 x=await runJE('/onesocial/events/p/u1','u1',true);ok(x.signs.length===0&&!x.calls.length,'nested /events/p owner: no signing/reconcile');
 x=await runJE('/onesocial/profile','u1');ok(x.signs.length===0&&!x.calls.length,'default (not the owner Profile surface): no signing, no reconcile');
 x=await runJE('/onesocial/profile','u1',false);ok(x.signs.length===0&&!x.calls.length,'own=false (rentals/other profile): no signing, no reconcile');
 {const ss=mkSS();const a1=await runJE('/onesocial/profile','u1',true,ss);const a2=await runJE('/onesocial/profile','u1',true,ss);ok(a1.calls.length===1&&a2.calls.length===0,'full reload in same session: reconcile NOT repeated (aligned cadence)');}
 // owRecSoon: error keeps polling and keeps the notice
 const rs=s.indexOf('const owRecSoon='),re=s.indexOf('const owDel=',rs);const rsrc=s.slice(rs,re);
 async function poll(seq){const msgs=[];let ticks=0;const timers=[];const si=(fn)=>{timers.push({fn,off:false});return timers.length-1};const ci=(i)=>{timers[i].off=true};let k=0;
  const C={functions:{invoke:async()=>{const v=seq[Math.min(k++,seq.length-1)];if(v==='throw')throw new Error('net');return v}}};
  const F=new Function('C','owSetMsg','setInterval','clearInterval',rsrc.slice(0,rsrc.indexOf('const owVis'))+';return owRecSoon');const f=F(C,m=>msgs.push(m),si,ci);f();
  for(let i=0;i<8;i++){for(const t of timers)if(!t.off)await t.fn()}return{active:timers.some(t=>!t.off),msgs,calls:k}}
 let pr=await poll([{data:null,error:{message:'503'}}]);ok(pr.msgs.length===0&&pr.calls>=6,'owRecSoon: reconcile 503 ({data:null,error}) keeps polling and keeps the notice');
 pr=await poll(['throw']);ok(pr.msgs.length===0&&pr.calls>=6,'owRecSoon: thrown error keeps polling and the notice');
 pr=await poll([{data:{pending:[{id:'a'}]},error:null}]);ok(pr.msgs.length===0&&pr.calls>=6,'owRecSoon: still pending keeps polling');
 pr=await poll([{data:null,error:{message:'503'}},{data:{pending:[],done:['a']},error:null}]);ok(pr.msgs.length===1&&pr.msgs[0]===null&&!pr.active,'owRecSoon: clears only when a good answer has no pending');
 // owVis / BB
 const vs=s.indexOf('const owRecSoon='),ve=s.indexOf('const owDel=',vs);const vsrc=s.slice(vs,ve);
 async function vis(inv,sel,v){const rec={msg:[],vm:{},sel:'unset'};const C={functions:{invoke:inv}};const F=new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s',vsrc+';return owVis');
  const fn=F(C,{current:false},sel,()=>{},m=>rec.msg.push(m),fv=>{rec.vm=fv(rec.vm)},x=>{rec.sel=x},(_,en)=>en,'en');await fn(v);return rec}
 let rec=await vis(async()=>({data:{updated:['a'],pending:[],failed:[],external:[]},error:null}),['a'],'private');ok(rec.vm.a==='private'&&rec.sel===null&&!rec.msg.some(Boolean),'complete hide: flagged, no message');
 rec=await vis(async()=>({data:{updated:[],pending:[{id:'a',reason:'legacy_url_still_serving'}],failed:[],external:[]},error:null}),['a'],'private');ok(rec.vm.a==='private'&&rec.msg.some(m=>m&&/up to a minute/.test(m)),'pending hide: shown hidden + "up to a minute" notice (not a success claim)');
 rec=await vis(async()=>({data:{updated:[],pending:[{id:'a',reason:'x'}],failed:[],external:[]},error:null}),['a'],'public');ok(!rec.vm.a&&rec.msg.some(m=>m&&/Not public yet/.test(m)),'pending unhide: NOT flagged public, notice says still hidden');
 rec=await vis(async()=>({data:{updated:['a'],pending:[],failed:[],external:['a']},error:null}),['a'],'archived');ok(rec.msg.some(m=>m&&/other sites/.test(m)),'external media: listing-only notice (EN)');
 const F2=new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s',vsrc+';return owVis');let es=[];await F2({functions:{invoke:async()=>({data:{updated:['a'],external:['a']},error:null})}},{current:false},['a'],()=>{},m=>es.push(m),()=>{},()=>{},(_,en,e)=>e,'es')('archived');ok(es.some(m=>m&&/otros sitios/.test(m)),'external media notice (ES)');
 rec=await vis(async()=>({data:null,error:{message:'500'}}),['a'],'private');ok(rec.msg.some(m=>/Nothing was lost/.test(m||''))&&!rec.vm.a,'function error: safe, nothing flagged');
 rec=await vis(async()=>({data:{updated:['a'],pending:[],failed:[{id:'b',reason:'x'}],external:[]},error:null}),['a','b'],'private');ok(rec.vm.a==='private'&&!rec.vm.b&&rec.msg.some(Boolean),'partial: only confirmed flagged');
 const bs=s.indexOf('async function BB('),be=s.indexOf('function UB(');const bsrc=s.slice(bs,be);
 const mkBB=(res)=>{const calls=[];const C={functions:{invoke:async(n,{body})=>{calls.push([n,body]);return res}},storage:{from:()=>{throw new Error('direct storage remove must not be used')}},from:()=>{throw new Error('no direct row delete')}};return{calls,f:new Function('C',bsrc+';return BB')(C)}};
 let bb=mkBB({data:{deleted:['p1'],cleanup_pending:[]},error:null});await bb.f({id:'p1',items:[]},'u1');ok(bb.calls[0][0]==='media-visibility'&&bb.calls[0][1].action==='delete'&&bb.calls[0][1].ids[0]==='p1','BB deletes through owner-authorized function, no client storage path');
 bb=mkBB({data:{deleted:[],failed:[{id:'p1'}]},error:null});let thr=false;try{await bb.f({id:'p1',items:[]},'u1')}catch{thr=true}ok(thr,'BB throws when not deleted (tile stays, user told)');
 bb=mkBB({data:null,error:{message:'x'}});thr=false;try{await bb.f({id:'p1',items:[]},'u1')}catch{thr=true}ok(thr,'BB throws on function error');

 // ===== v5 client =====
 { // reconcile pages through the cursor
  const calls=[];const C={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}})},functions:{invoke:async(n,{body})=>{calls.push(body);return body.cursor?{data:{pending:[],next:null},error:null}:{data:{pending:[],next:'cur1'},error:null}}}};
  const F=new Function('C','location','window','sessionStorage',helper+jsrc+';return jE');const g=F(C,{pathname:'/onesocial/profile'},{},mkSS(),'*','*',(p,i)=>p);
  const C2={from:()=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,then:r=>r({data:[],error:null})};return q}};
  await g('u1',500,true).catch(()=>{});await new Promise(r=>setTimeout(r,20));
  ok(calls.length===2&&calls[0].action==='reconcile'&&!calls[0].cursor&&calls[1].cursor==='cur1','reconcile follows the server cursor to the next page');
 }
 { const ss=mkSS();const calls=[];const C={auth:{getSession:async()=>({data:{session:{user:{id:'u2'}}}})},functions:{invoke:async(n,{body})=>{calls.push(body);return{data:{pending:[],next:'c'+calls.length},error:null}}}};
  const F=new Function('C','location','window','sessionStorage',helper+jsrc+';return owRecon');F(C,{pathname:'/onesocial/profile'},{},ss)('u2');await new Promise(r=>setTimeout(r,30));ok(calls.length<=8,'reconcile cursor loop is bounded ('+calls.length+' calls)'); }
 rec=await vis(async()=>({data:{updated:['a'],pending:[],failed:[],external:[],shared:[{id:'a',files:1}]},error:null}),['a'],'private');
 ok(rec.vm.a==='private'&&rec.msg.some(m=>m&&/still visible/.test(m))&&!rec.msg.some(m=>m&&/Hidden\.$/.test(m)),'shared file: row flagged hidden, user told the file stays available while another post shows it (not "private")');
 { const F3=new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s',vsrc+';return owVis');const ms=[];await F3({functions:{invoke:async()=>({data:{updated:['a'],shared:[{id:'a',files:1}]},error:null})}},{current:false},['a'],()=>{},m=>ms.push(m),()=>{},()=>{},(_x,en,es)=>es,'es')('private');ok(ms.some(m=>m&&/sigue visible/.test(m)),'shared notice in Spanish'); }

 // ===== v6 client =====
 rec=await vis(async()=>({data:{updated:['b'],pending:[{id:'a',reason:'x'}],failed:[],external:[],shared:[{id:'b',files:1}],unmanaged:[{id:'b',files:1}],superseded:[]},error:null}),['a','b'],'private');
 ok(rec.msg.some(m=>m&&/up to a minute/.test(m)&&/still visible/.test(m)&&/can't lock/.test(m)),'mixed pending + shared + unmanaged: ALL notices shown together (shared notice survives pending)');
 rec=await vis(async()=>({data:{updated:['a'],pending:[],failed:[],external:[],unmanaged:[{id:'a',files:1}]},error:null}),['a'],'private');
 ok(rec.vm.a==='private'&&rec.msg.some(m=>m&&/can't lock/.test(m)),'unmanaged file: hidden + honest notice (EN)');
 { const ms=[];await new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s',vsrc+';return owVis')({functions:{invoke:async()=>({data:{updated:['a'],unmanaged:[{id:'a',files:1}]},error:null})}},{current:false},['a'],()=>{},m=>ms.push(m),()=>{},()=>{},(_x,en,es)=>es,'es')('private');ok(ms.some(m=>m&&/no podemos bloquearlos/.test(m)),'unmanaged notice (ES)'); }
 rec=await vis(async()=>({data:{updated:[],pending:[],failed:[],external:[],superseded:['a']},error:null}),['a'],'private');
 ok(!rec.msg.some(m=>m&&/Couldn't update/.test(m))&&rec.sel===null,'double tap: superseded id is NOT "Couldn\'t update every post"');
 { const seen=[];const msgs=[];const timers=[];const si=(fn)=>{timers.push({fn,off:false});return timers.length-1};const ci=(i)=>{timers[i].off=true};
   const C={functions:{invoke:async(n,{body})=>{seen.push(body.cursor||null);return body.cursor?{data:{pending:[],next:null},error:null}:{data:{pending:[],next:'cur9'},error:null}}}};
   const rs2=s.indexOf('const owRecSoon='),re2=s.indexOf('const owDel=',rs2);const src2=s.slice(rs2,re2);
   const f=new Function('C','owSetMsg','setInterval','clearInterval',src2.slice(0,src2.indexOf('const owVis'))+';return owRecSoon')(C,m=>msgs.push(m),si,ci);f();for(const t of timers)await t.fn();
   ok(seen.length===2&&seen[1]==='cur9'&&msgs.length===1&&msgs[0]===null,'owRecSoon follows the cursor across pages and clears only when every page is clean'); }
 { const seen=[];const C={auth:{getSession:async()=>({data:{session:{user:{id:'u7'}}}})},functions:{invoke:async()=>({data:{pending:['p1'],next:null,unknown:false},error:null})}};
   const win={dispatchEvent:e=>seen.push(e.type)};const ss=(()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}})();
   new Function('C','location','window','sessionStorage',helper+jsrc+';return owRecon')(C,{pathname:'/onesocial/profile'},win,ss)('u7');await new Promise(r=>setTimeout(r,30));
   ok(seen.includes('ow-media-pending')&&win.__owPend===1,'mount reconcile with pending: announces it so the screen shows the notice and restarts polling (after ONE reload)');
   const seen2=[];const C2={auth:C.auth,functions:{invoke:async()=>({data:{pending:['journal'],unknown:true,next:null},error:null})}};const win2={dispatchEvent:e=>seen2.push(e.type)};
   new Function('C','location','window','sessionStorage',helper+jsrc+';return owRecon')(C2,{pathname:'/onesocial/profile'},win2,ss)('u7');await new Promise(r=>setTimeout(r,30)); }
 // index id and manifest id match
 { const idm=s.match(/\d{14}-profileprivate\d/g)||[];const man=JSON.parse(fs.readFileSync('../../app-version.json','utf8')).buildId;ok(idm.length===1&&idm[0]===man,'index build id ('+idm[0]+') equals manifest id ('+man+')'); }
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})();
