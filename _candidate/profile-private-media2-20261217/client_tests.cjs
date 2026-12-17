const fs=require('fs');const s=fs.readFileSync('../index-WguBc3sX.js','utf8');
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
 async function runJE(path,uid){const calls=[];const C={auth:{getSession:async()=>({data:{session:{user:{id:uid}}}})},functions:{invoke:async(n,{body})=>{calls.push(['fn',body.action]);return{data:{},error:null}}},from:(t)=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,in:()=>q,then:(res)=>res({data:t==='media_posts'?[{id:'p1',visibility:'private',media_url:base+'u1/b.webp',thumbnail_url:null}]:[],error:null})};return q}};
  const signs=[];C.storage={from:()=>({createSignedUrls:async(n)=>{signs.push(n);return{data:n.map(x=>({path:x,signedUrl:'S'+x})),error:null}}})};
  const F=new Function('C','location','window','IB','LB','RB',helper+jsrc+';return jE');const g=F(C,{pathname:path},{},'*','*',(p,i)=>p.map(x=>({...x,items:i})));const o=await g('u1');await new Promise(r=>setTimeout(r,20));return{o,calls,signs}}
 let x=await runJE('/onesocial/profile','u1');ok(x.signs.length===1,'profile route: owner hidden path signed');ok(x.calls.some(c=>c[1]==='reconcile'),'profile route: reconcile fired once for owner');
 x=await runJE('/onesocial/event/abc','u1');ok(x.signs.length===0,'EVENT landing: NO hidden-path signing');ok(!x.calls.length,'EVENT landing: no reconcile call');
 x=await runJE('/p/u1','other');ok(!x.calls.length,'someone else viewing: no reconcile');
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
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})();
