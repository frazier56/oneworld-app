import * as M from './mv.mts';
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://x.supabase.co':'k'}};
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const U='11111111-1111-1111-1111-111111111111';
function mk(o={}){
 const st={selCount:0,buckets:{media:new Set(),'media-private':new Set()},tables:{media_posts:[],media_post_items:[],media_visibility_journal:[]},legacy:new Set(),log:[],o};
 const fail=(k)=>{const f=st.o[k];if(!f)return false;if(typeof f==='number'){if(f>0){st.o[k]=f-1;return true}return false}return true};
 const storage={from:b=>({
  list:async(dir,opt)=>{ if(fail('listErr')) return {data:null,error:{message:'400 bad'}}; if(st.o.listAfterMove&&st.moved){st.o.listAfterMove--; if(st.o.listAfterMove===0){return {data:null,error:{message:'meta'}}}}
    st.listCalls=(st.listCalls||0)+1;const out=[...st.buckets[b]].filter(n=>n.startsWith(dir+'/')&&n.slice(dir.length+1).includes(opt.search)).sort().map(n=>({name:n.slice(dir.length+1)})).slice(opt.offset||0,(opt.offset||0)+(opt.limit||100));return{data:out,error:null}},
  move:async(n,_,{destinationBucket:d})=>{ if(fail('moveErr')) return{data:null,error:{message:'move boom'}}; st.buckets[b].delete(n);st.buckets[d].add(n);st.moved=true;st.log.push(['move',n,b,d]);return{data:{},error:null}},
  remove:async(ns)=>{ if(fail('removeErr')) return{data:null,error:{message:'rm boom'}}; for(const n of ns){st.buckets[b].delete(n)}st.log.push(['remove',b,ns]);return{data:ns,error:null}}})};
 const q=(t)=>{let rows=st.tables[t],f=[],op='sel',patch=null,lim=null,ord=null,rng=null;const api={
  select:()=>api,eq:(c,v)=>(f.push(r=>r[c]===v),api),neq:(c,v)=>(f.push(r=>r[c]!==v),api),in:(c,v)=>(f.push(r=>v.includes(r[c])),api),limit:(n)=>{lim=n;return api},range:(a,b)=>{rng=[a,b];return api},order:(c,o)=>{ord=[c,!(o&&o.ascending===false)];return api},gt:(c,v)=>(f.push(r=>r[c]>v),api),ilike:(c,p)=>{const needle=p.replace(/^%|%$/g,'').replace(/\\(.)/g,'$1').toLowerCase();f.push(r=>typeof r[c]==='string'&&r[c].toLowerCase().includes(needle));return api},
  not:(c,_,v)=>{const ids=v.replace(/[()]/g,'').split(',');f.push(r=>!ids.includes(r[c]));return api},
  or:(s)=>{const m=[...s.matchAll(/(\w+)\.ilike\.%\/(.*?)(?:,|$)/g)];f.push(r=>m.some(x=>r[x[1]]&&r[x[1]].toLowerCase().endsWith('/'+x[2].replace(/\\/g,'').toLowerCase())));return api},
  update:(p)=>{op='upd';patch=p;return api},delete:()=>{op='del';return api},insert:(r)=>{op='ins';patch=r;return api},single:()=>api,
  then:(res)=>{ if(op==='sel'&&st.o.refErr&&(t==='media_posts'||t==='media_post_items')&&rng) return res({data:null,error:{message:'rd'}});
    if(op==='sel'&&t==='media_posts'&&st.o.postSelFailAfter!==undefined&&st.selCount++>=st.o.postSelFailAfter) return res({data:null,error:{message:'rr'}});
    if(t==='media_visibility_journal'&&op==='upd'&&st.o.journalFailState&&patch.state===st.o.journalFailState&&!st.jfDone){st.jfDone=true;return res({data:null,error:{message:'jf'}})}
    if(t==='media_posts'&&op==='upd'&&st.o.flagErr) return res({data:null,error:{message:'x'}});
    if(t==='media_visibility_journal'&&st.o.journalErr&&(op==='ins'||op==='upd')&&st.o.journalErr--){ return res({data:null,error:{message:'jx'}})}
    let m=rows.filter(r=>f.every(x=>x(r)));
    if(op==='ins'){const r={id:'j'+(rows.length+1),...patch};rows.push(r);return res({data:r,error:null})}
    if(op==='upd'){m.forEach(r=>Object.assign(r,patch));return res({data:m,error:null})}
    if(op==='del'){st.tables[t]=rows.filter(r=>!m.includes(r));rows=st.tables[t];return res({data:m,error:null})}
    if(ord){m=[...m].sort((a,b)=>a[ord[0]]<b[ord[0]]?-1:a[ord[0]]>b[ord[0]]?1:0);if(!ord[1])m.reverse()}if(rng)m=m.slice(rng[0],rng[1]+1);if(lim)m=m.slice(0,lim);return res({data:m,error:null})}};return api};
 const rpc=async(fn,{p_post,p_user})=>{ if(st.o.rpcFail) return {data:null,error:{message:'tx boom'}}; if(st.o.rpcDelayed) await new Promise(r=>setTimeout(r,5));const ps=st.tables.media_posts;const i=ps.findIndex(r=>r.id===p_post&&r.user_id===p_user);if(i<0)return{data:false,error:null};st.tables.media_post_items=st.tables.media_post_items.filter(r=>r.post_id!==p_post);ps.splice(i,1);return{data:true,error:null}};
 const admin={storage,from:q,rpc};return {admin,st};
}
globalThis.__st=new Map();
globalThis.fetch=async(url,{method})=>{const n=decodeURIComponent(url.split('/object/public/media/')[1]);if(globalThis.__st.has(n)){const v=globalThis.__st.get(n);if(v==='throw')throw new Error('net');return{status:v}}return {status:globalThis.__legacy.has(n)?200:400}};
globalThis.__legacy=new Set();
const base='https://x.supabase.co/storage/v1/object/public/media/';
function post(st,id,names,vis='public',ext=false){st.tables.media_posts.push({id,user_id:U,visibility:vis,media_url:base+names[0],thumbnail_url:names[1]?base+names[1]:(ext?'https://ext/x.jpg':null)});st.buckets[vis==='public'?'media':'media-private'].add(names[0]);if(names[1])st.buckets[vis==='public'?'media':'media-private'].add(names[1])}
const A='aaaaaaaa-0000-0000-0000-000000000001',B='aaaaaaaa-0000-0000-0000-000000000002';
const n1=U+'/a.webp',n2=U+'/b.webp';
(async()=>{
 let t=mk();post(t.st,A,[n1,n2]);let r=await M.doSet(t.admin,U,[A],'private');
 ok(r.updated[0]===A&&t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'hide moves both objects');
 ok(t.st.tables.media_posts[0].visibility==='private','row hidden');ok(t.st.tables.media_visibility_journal[0].state==='done','journal done');
 r=await M.doSet(t.admin,U,[A],'public');ok(r.updated[0]===A&&t.st.buckets.media.has(n1)&&t.st.tables.media_posts[0].visibility==='public','unhide round trip, row public last');
 // legacy URL still serving -> pending then done
 t=mk();post(t.st,A,[n1]);globalThis.__legacy=new Set([n1]);r=await M.doSet(t.admin,U,[A],'private');
 ok(r.pending.length===1&&r.updated.length===0&&t.st.tables.media_visibility_journal[0].state==='retiring','legacy URL still serving keeps hide PENDING (retiring)');
 ok(t.st.tables.media_posts[0].visibility==='private','row already unlisted while pending');
 let rc=await M.doReconcile(t.admin,U);ok(rc.pending.includes(A),'reconcile still pending while serving');
 globalThis.__legacy=new Set();rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.tables.media_visibility_journal[0].state==='done','reconcile completes once old URL denied');
 // metadata error pre-move (list 400) -> no mutation, no false success
 t=mk({listErr:99});post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');
 ok(r.updated.length===0&&r.pending.length===1&&t.st.log.length===0&&t.st.buckets.media.has(n1),'resolved 400 listing error is NOT absence: no mutation, pending, no false success');
 // metadata fails right after the move (hide): journal records moved, object not lost, retry completes
 t=mk({listAfterMove:1});post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');
 let j=t.st.tables.media_visibility_journal[0];
 ok(r.pending.length===1&&j.progress[n1]==='moved'&&t.st.buckets['media-private'].has(n1),'post-move verify failure (hide): move journaled before verification');
 rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'hide retry completes, object in private');
 // unhide with post-move failure: row stays hidden, objects returned private
 t=mk();post(t.st,A,[n1,n2],'private');t.st.o.listAfterMove=0;t.st.moved=false;
 t.st.o.listAfterMove=2; // fail in the middle after first move
 r=await M.doSet(t.admin,U,[A],'public');
 ok(t.st.tables.media_posts[0].visibility==='private'&&r.updated.length===0,'unhide failure: row stays hidden (unpublished)');
 ok(!t.st.buckets.media.has(n1)&&!t.st.buckets.media.has(n2),'unhide failure: nothing left public (rolled back)');
 // unhide failure with compensation failing -> rollback_pending persisted then reconcile
 t=mk();post(t.st,A,[n1,n2],'private');t.st.o.flagErr=true;t.st.o.removeErr=0;r=await M.doSet(t.admin,U,[A],'public');
 ok(r.pending.length===1&&t.st.tables.media_posts[0].visibility==='private','row update failure on unhide: pending, row hidden');
 ok(!t.st.buckets.media.has(n1),'row update failure: objects returned private');
 t=mk();post(t.st,A,[n1],'private');t.st.o.flagErr=true;t.st.o.moveErr=0;
 // failed compensation: first move ok, flag fails, then move-back fails
 let calls=0;const orig=t.admin.storage.from;t.admin.storage.from=(b)=>{const x=orig(b);const mv=x.move;x.move=async(...a)=>{calls++;if(calls>=2)return{data:null,error:{message:'comp boom'}};return mv(...a)};return x};
 r=await M.doSet(t.admin,U,[A],'public');j=t.st.tables.media_visibility_journal.at(-1);
 ok(r.pending.length===1&&t.st.tables.media_posts[0].visibility==='private'&&(j.state==='rollback_pending'||j.state==='pending')&&j.target==='private','failed compensation persisted as reconciliation work (target private)');
 t.admin.storage.from=orig;t.st.o.flagErr=false;rc=await M.doReconcile(t.admin,U);ok(t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'reconcile finishes the rollback: object private again');
 // duplicate copy: src removed only after dst confirmed; tracked
 t=mk();post(t.st,A,[n1]);t.st.buckets['media-private'].add(n1);r=await M.doSet(t.admin,U,[A],'private');j=t.st.tables.media_visibility_journal[0];
 ok(r.updated[0]===A&&!t.st.buckets.media.has(n1)&&j.progress[n1]==='verified','duplicate copy (hide): public src removed, tracked');
 t=mk();post(t.st,A,[n1],'private');t.st.buckets.media.add(n1);r=await M.doSet(t.admin,U,[A],'public');ok(r.updated[0]===A&&!t.st.buckets['media-private'].has(n1)&&t.st.buckets.media.has(n1),'duplicate copy (unhide) resolved');
 t=mk({removeErr:true});post(t.st,A,[n1]);t.st.buckets['media-private'].add(n1);r=await M.doSet(t.admin,U,[A],'private');ok(r.pending.length===1&&r.updated.length===0,'duplicate cleanup failure -> pending, not success');
 // journal unavailable before mutation -> no storage mutation
 t=mk({journalErr:99});post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');ok(t.st.log.length===0&&r.failed.length===1&&t.st.tables.media_posts[0].visibility==='public','journal failure aborts BEFORE any mutation');
 // external flag
 t=mk();post(t.st,A,[n1],'public',true);r=await M.doSet(t.admin,U,[A],'private');ok(r.external.includes(A),'external-linked item flagged (listing-only)');
 // other owner
 t=mk();post(t.st,A,[n1]);t.st.tables.media_posts[0].user_id='someone';r=await M.doSet(t.admin,U,[A],'private');ok(r.failed[0].reason==='not_found'&&t.st.log.length===0,'not owner: untouched');
 // delete
 t=mk();post(t.st,A,[n1,n2],'private');let d=await M.doDelete(t.admin,U,[A]);
 ok(d.deleted[0]===A&&!t.st.buckets['media-private'].has(n1)&&!t.st.buckets['media-private'].has(n2)&&t.st.tables.media_posts.length===0,'private post delete removes private objects (canonical keys)');
 t=mk();post(t.st,A,[n1,n2]);d=await M.doDelete(t.admin,U,[A]);ok(d.deleted[0]===A&&!t.st.buckets.media.has(n1),'public delete positive control');
 t=mk();post(t.st,A,[n1],'private');t.st.buckets.media.add(n1);d=await M.doDelete(t.admin,U,[A]);ok(!t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1),'delete clears an object present in either/both buckets');
 t=mk();post(t.st,A,[n1,n2]);post(t.st,B,[n1]);t.st.tables.media_posts[1].media_url=base+n1;d=await M.doDelete(t.admin,U,[A]);ok(t.st.buckets.media.has(n1)&&!t.st.buckets.media.has(n2),'object still referenced by another post is preserved');
 t=mk({removeErr:true});post(t.st,A,[n1],'private');d=await M.doDelete(t.admin,U,[A]);j=t.st.tables.media_visibility_journal[0];
 ok(d.deleted[0]===A&&d.cleanup_pending[0]===A&&j.state==='pending'&&j.target==='delete','cleanup failure: durable cleanup work recorded and surfaced');
 t.st.o.removeErr=false;rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&!t.st.buckets['media-private'].has(n1),'reconcile retries the cleanup to completion');
 t=mk({listErr:99});post(t.st,A,[n1],'private');d=await M.doDelete(t.admin,U,[A]);ok(d.cleanup_pending.length===1&&t.st.buckets['media-private'].has(n1),'metadata error during delete is not read as absence');
 // sweep of previously hidden rows with public objects
 t=mk();post(t.st,A,[n1,n2],'private');t.st.buckets['media-private'].delete(n1);t.st.buckets.media.add(n1);rc=await M.doReconcile(t.admin,U);
 ok(rc.done.includes(A)&&t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'sweep: previously hidden row with public object reconciled');
 t=mk();post(t.st,A,[n1]);rc=await M.doReconcile(t.admin,U);ok(rc.done.length===0&&rc.pending.length===0&&t.st.log.length===0,'sweep ignores public rows, idempotent');
 rc=await M.doReconcile(t.admin,U);ok(t.st.log.length===0,'second reconcile no-op');
 // objName shapes
 ok(M.objName('https://x/storage/v1/object/sign/media-private/'+n1+'?token=t')===n1&&M.objName('https://x/storage/v1/object/public/media/'+n1)===n1,'objName accepts signed/private/public shapes');

 // ===== v4 hostile tests (Max HOLD on eb93faa9) =====
 const sb='https://x.supabase.co/storage/v1/object/sign/media-private/';
 // (1) 503/5xx/429/network on legacy HEAD = inconclusive, never completion
 for (const code of [503,500,429,'throw']) { globalThis.__st=new Map([[n1,code]]); t=mk();post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');j=t.st.tables.media_visibility_journal[0];
  ok(r.updated.length===0&&r.pending.length===1&&j.state==='retiring'&&j.last_error==='legacy_check_inconclusive','legacy HEAD '+code+': inconclusive -> pending retiring, not done');
  rc=await M.doReconcile(t.admin,U);ok(rc.pending.includes(A)&&!rc.done.length,'reconcile on '+code+' still pending'); }
 for (const code of [400,403,404]) { globalThis.__st=new Map([[n1,code]]); t=mk();post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');ok(r.updated[0]===A,'legacy HEAD '+code+': confirmed denied -> done'); }
 globalThis.__st=new Map([[n1,503]]);t=mk();post(t.st,A,[n1]);await M.doSet(t.admin,U,[A],'private');globalThis.__st=new Map([[n1,404]]);rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.tables.media_visibility_journal[0].state==='done','503 then confirmed denied -> done');
 globalThis.__st=new Map();
 // (2a) failed first hide flag write: row stays public, reconcile must NOT move the file private
 t=mk({flagErr:true});post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');
 ok(r.failed.length===1&&r.failed[0].reason==='flag_failed'&&t.st.tables.media_posts[0].visibility==='public'&&t.st.log.length===0,'hide flag write fails: failed, row public, no storage move');
 t.st.o.flagErr=false;rc=await M.doReconcile(t.admin,U);
 ok(t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1)&&t.st.log.length===0&&!rc.done.includes(A),'reconcile after failed hide flag: file stays public with its public row');
 ok(t.st.tables.media_visibility_journal.every(x=>x.state!=='pending'&&x.state!=='failed'&&x.state!=='retiring'),'failed-flag job closed (aborted), not left open');
 // legacy v3 job left in state failed with a public row: must not move
 t=mk();post(t.st,A,[n1]);t.st.tables.media_visibility_journal.push({id:'jold',user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'failed',attempts:1,last_error:'flag_failed'});
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets.media.has(n1)&&t.st.log.length===0,'old v3 failed job + public row: reconcile moves nothing');
 // hide: row write actually applied but error reported -> verified by re-read, continues
 t=mk();post(t.st,A,[n1]);{const o0=t.admin.from;t.admin.from=(tb)=>{const a=o0(tb);if(tb==='media_posts'){const u=a.update;a.update=(p)=>{const x=u(p);const th=x.then;x.then=(res)=>th((v)=>res({data:null,error:{message:'lost ack'}}));return x};}return a};}
 r=await M.doSet(t.admin,U,[A],'private');ok(t.st.tables.media_posts[0].visibility==='private'&&r.updated[0]===A,'hide: flag write error but row actually hidden -> verified by read-back and completed');
 // hide journals the row step
 t=mk();post(t.st,A,[n1]);await M.doSet(t.admin,U,[A],'private');ok(t.st.tables.media_visibility_journal[0].progress.$row==='hidden','hide journals/verifies row step ($row=hidden)');
 // (2b) unhide: failed final journal save after public row write must not move file private
 t=mk();post(t.st,A,[n1],'private');t.st.o.journalFailState='done';r=await M.doSet(t.admin,U,[A],'public');
 ok(t.st.tables.media_posts[0].visibility==='public'&&t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1),'unhide: final journal save fails after public row -> file stays public (no public-row/private-file)');
 ok(r.updated.length===0&&r.pending.length===1,'unhide with unsaved final journal: pending, not success');
 rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.buckets.media.has(n1)&&t.st.tables.media_visibility_journal.at(-1).state==='done'&&t.st.tables.media_visibility_journal.at(-1).target==='public','reconcile forward-completes unhide');
 // unhide: row unreadable during recovery -> mutate nothing
 t=mk({postSelFailAfter:1});post(t.st,A,[n1],'private');r=await M.doSet(t.admin,U,[A],'public');
 ok(t.st.log.length===0&&t.st.tables.media_posts[0].visibility==='private'&&r.updated.length===0,'unhide with unreadable row: no storage mutation, still hidden');
 // compensation ordering across attempts: rollback job while row is PUBLIC (user/other attempt unhid) must not move private
 t=mk();post(t.st,A,[n1],'public');t.st.tables.media_visibility_journal.push({id:'jr',user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'rollback_pending',attempts:1});
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets.media.has(n1)&&t.st.log.length===0&&t.st.tables.media_visibility_journal[0].state==='aborted','stale rollback with public row: aborted, nothing moved');
 // rollback with hidden row still completes
 t=mk();post(t.st,A,[n1],'private');t.st.buckets['media-private'].delete(n1);t.st.buckets.media.add(n1);t.st.tables.media_visibility_journal.push({id:'jr',user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'rollback_pending',attempts:1});
 rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.buckets['media-private'].has(n1),'rollback with hidden row completes');
 // (3) shared deletion: canonical keys across encodings
 const nsp=U+'/my file (1).webp';
 for (const [lbl,url] of [['encoded per-segment signed',sb+U+'/'+encodeURIComponent('my file (1).webp')+'?token=abc'],['fully encoded signed',sb+encodeURIComponent(nsp)+'?token=abc'],['raw public',base+nsp],['lowercase hex',sb+U+'/'+encodeURIComponent('my file (1).webp').toLowerCase().replace(/%([0-9a-f]{2})/g,(m)=>m)+'?token=abc']]) {
  t=mk();post(t.st,A,[nsp]);post(t.st,B,[n2]);t.st.tables.media_posts[1].media_url=url;d=await M.doDelete(t.admin,U,[A]);
  ok(t.st.buckets.media.has(nsp)&&d.deleted[0]===A,'shared reference ('+lbl+') preserves the object'); }
 t=mk();post(t.st,A,[nsp]);t.st.tables.media_post_items.push({id:'i1',post_id:B,media_url:sb+U+'/'+encodeURIComponent('my file (1).webp')+'?token=z',thumbnail_url:null});d=await M.doDelete(t.admin,U,[A]);ok(t.st.buckets.media.has(nsp),'shared via media_post_items signed URL preserved');
 t=mk();post(t.st,A,[nsp]);t.st.tables.media_posts[0].media_url=base+nsp;d=await M.doDelete(t.admin,U,[A]);ok(!t.st.buckets.media.has(nsp)&&d.deleted[0]===A,'unshared object with space/parens still deleted (positive control)');
 // fail closed: reference read error -> delete aborted, nothing destroyed, row kept
 t=mk({refErr:true});post(t.st,A,[n1]);d=await M.doDelete(t.admin,U,[A]);
 ok(d.deleted.length===1&&d.cleanup_pending[0]===A&&t.st.buckets.media.has(n1)&&t.st.log.filter(x=>x[0]==='remove').length===0&&t.st.tables.media_visibility_journal[0].state==='pending','reference read fails (v6): row deleted, file NOT removed, journaled pending for retry (fail closed)');
 // fail closed: truncated candidate list
 t=mk();post(t.st,A,[n1]);for(let k=0;k<2100;k++)t.st.tables.media_posts.push({id:'x'+String(k).padStart(5,'0'),user_id:'o',visibility:'public',media_url:'https://ext.example/a/'+n1+'?k='+k,thumbnail_url:null});
 d=await M.doDelete(t.admin,U,[A]);ok(d.cleanup_pending[0]===A&&t.st.buckets.media.has(n1),'more than 2000 full-key candidates: fail closed (file kept, pending)');

 // ===== v5 tests (attacker report on f2d7a1c5 + build review) =====
 const C2='aaaaaaaa-0000-0000-0000-000000000003';
 const shareFixture=()=>{const t=mk();post(t.st,A,[n1]);post(t.st,B,[n1]);t.st.tables.media_posts[1].media_url=base+n1;return t};
 // (1) BLOCK: hiding one of two posts that share a file keeps the file public so the other post still renders
 t=shareFixture();r=await M.doSet(t.admin,U,[A],'private');
 ok(r.updated[0]===A&&t.st.tables.media_posts[0].visibility==='private'&&t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1),'shared file: hiding post A leaves the file public for visible post B');
 ok(r.shared.length===1&&r.shared[0].id===A&&r.shared[0].files===1,'shared file: response reports row hidden + file still shared (not fully private)');
 ok(t.st.log.length===0,'shared file: no storage mutation at all');
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets.media.has(n1)&&t.st.log.length===0&&!rc.pending.length,'sweep: hidden row whose file a visible post needs is NOT moved private');
 // hiding the second post too moves the file private
 r=await M.doSet(t.admin,U,[B],'private');ok(r.updated[0]===B&&t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1)&&!(r.shared||[]).length,'shared file: when the last referencing post is hidden the file moves private');
 // both hidden in one call
 t=shareFixture();r=await M.doSet(t.admin,U,[A,B],'private');ok(r.updated.length===2&&t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'shared file: hiding both posts in one call ends private');
 // unhide A while B stays hidden: file public again, B's hidden row is not re-hidden (A needs it)
 r=await M.doSet(t.admin,U,[A],'public');ok(r.updated[0]===A&&t.st.buckets.media.has(n1),'shared file: unhide A brings the file public');
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets.media.has(n1)&&!rc.pending.length,'sweep leaves the file public while visible post A needs it');
 // shared via an item row of a public post
 t=mk();post(t.st,A,[n1]);post(t.st,B,[n2]);t.st.tables.media_post_items.push({id:'i1',post_id:B,media_url:sb+n1+'?token=q',thumbnail_url:null});r=await M.doSet(t.admin,U,[A],'private');
 ok(t.st.buckets.media.has(n1)&&r.shared[0]&&r.shared[0].id===A,'shared via an item row of a visible post: file stays public');
 // other post hidden already: not a visible reference
 t=mk();post(t.st,A,[n1]);post(t.st,B,[n2],'private');t.st.tables.media_posts[1].media_url=base+n1;r=await M.doSet(t.admin,U,[A],'private');
 ok(t.st.buckets['media-private'].has(n1)&&!(r.shared||[]).length,'other referencing post already hidden: file moves private');
 // fail closed: reference read error on hide: row hidden, file stays public, pending (never moved)
 t=mk({refErr:true});post(t.st,A,[n1]);r=await M.doSet(t.admin,U,[A],'private');
 ok(r.pending[0]&&r.pending[0].reason==='shared_check_failed'&&t.st.buckets.media.has(n1)&&t.st.log.length===0&&t.st.tables.media_posts[0].visibility==='private','hide with unreadable references: fail closed (file stays public, pending, row hidden)');
 t.st.o.refErr=false;rc=await M.doReconcile(t.admin,U);ok(t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'sweep completes the private move once references are readable');
 // (2) superseded job must not rewrite its own superseded state
 t=mk();post(t.st,A,[n1]);globalThis.__st=new Map([[n1,200]]);r=await M.doSet(t.admin,U,[A],'private');const j1=t.st.tables.media_visibility_journal[0];ok(j1.state==='retiring','precondition: first hide pending (old link serving)');
 const stale={id:j1.id,user_id:U,post_id:A,target:'private',names:[n1],progress:{...j1.progress},state:'retiring',attempts:1};
 globalThis.__st=new Map();r=await M.doSet(t.admin,U,[A],'private');ok(j1.state==='superseded','first job superseded by the second');
 const sr0=await M.settle(t.admin,stale);ok(sr0==='aborted'&&j1.state==='superseded'&&j1.last_error!=='x','stale in-memory job aborts and the journal row stays superseded');
 {const stale2={id:j1.id,user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'pending',attempts:0};await M.settle(t.admin,stale2);ok(j1.state==='superseded','superseded row never rewritten to pending/done/aborted');}
 // superseded public job mid-flight does not move files
 t=mk();post(t.st,A,[n1],'private');{const jr={id:'jz',user_id:U,post_id:A,target:'public',names:[n1],progress:{},state:'superseded',attempts:0};t.st.tables.media_visibility_journal.push(jr);const x=await M.settle(t.admin,{...jr,state:'pending'});ok(x==='aborted'&&t.st.log.length===0&&jr.state==='superseded','superseded unhide job: no storage move, state kept');}
 // heal: public row + object left private by a superseded job
 t=mk();post(t.st,A,[n1]);t.st.buckets.media.delete(n1);t.st.buckets['media-private'].add(n1);t.st.tables.media_visibility_journal.push({id:'js',user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'superseded',attempts:1});
 rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1)&&t.st.tables.media_posts[0].visibility==='public','sweep heals a public row whose file was left private (superseded job)');
 t=mk();post(t.st,A,[n1]);t.st.tables.media_visibility_journal.push({id:'js',user_id:U,post_id:A,target:'private',names:[n1],progress:{},state:'aborted',attempts:1});rc=await M.doReconcile(t.admin,U);ok(!rc.done.length&&t.st.log.length===0,'heal sweep is a no-op when the public row and file agree');
 // (3) presence check pages through >100 matches
 t=mk();for(let k=0;k<130;k++)t.st.buckets.media.add(U+'/aa'+String(k).padStart(3,'0')+'-zz-x.webp');t.st.buckets.media.add(U+'/zz-x.webp');
 ok(await M.present(t.admin,'media',U+'/zz-x.webp')===true,'presence: object beyond the first 100 matches is FOUND');t.st.listCalls=0;ok(await M.present(t.admin,'media',U+'/x.webp')===false&&t.st.listCalls>=2,'presence: genuinely absent object is absent after paging');
 t=mk();for(let k=0;k<130;k++)t.st.buckets.media.add(U+'/p'+String(k).padStart(3,'0')+'-q.webp');post(t.st,A,[U+'/q.webp']);r=await M.doSet(t.admin,U,[A],'private');ok(r.updated[0]===A&&t.st.buckets['media-private'].has(U+'/q.webp'),'hide of an object beyond 100 listing matches really moves it');
 // (4) delete: rows first
 t=mk({removeErr:true});post(t.st,A,[n1],'private');d=await M.doDelete(t.admin,U,[A]);ok(d.deleted[0]===A&&t.st.tables.media_posts.length===0&&t.st.buckets['media-private'].has(n1)&&d.cleanup_pending[0]===A,'delete: rows gone, file cleanup journaled for retry');
 t.st.o.removeErr=false;rc=await M.doReconcile(t.admin,U);ok(rc.done.includes(A)&&!t.st.buckets['media-private'].has(n1),'delete cleanup retried to completion');
 t=mk({rpcFail:true});post(t.st,A,[n1]);t.st.tables.media_post_items.push({id:'i1',post_id:A,media_url:base+n1,thumbnail_url:null});
 d=await M.doDelete(t.admin,U,[A]);ok(d.failed[0]&&d.failed[0].reason==='row_delete_failed'&&t.st.buckets.media.has(n1)&&t.st.tables.media_posts.length===1&&t.st.tables.media_post_items.length===1,'delete: forced parent/tx failure -> ALL child items kept, object untouched, post kept, reported failed');
 // shared re-check at cleanup: a reference that appeared after the journal was written keeps the object
 t=mk();post(t.st,A,[n1],'private');t.st.tables.media_visibility_journal.push({id:'jd',user_id:U,post_id:A,target:'delete',names:[n1],progress:{},state:'pending',attempts:1});post(t.st,B,[n2],'private');t.st.tables.media_posts[1].media_url=sb+n1+'?t=1';
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets['media-private'].has(n1)&&t.st.tables.media_visibility_journal[0].progress[n1]==='shared_kept','cleanup re-checks references: object newly shared is kept');
 t=mk({refErr:true});post(t.st,A,[n1],'private');t.st.tables.media_posts=[];t.st.tables.media_visibility_journal.push({id:'jd',user_id:U,post_id:A,target:'delete',names:[n1],progress:{},state:'pending',attempts:1});
 rc=await M.doReconcile(t.admin,U);ok(t.st.buckets['media-private'].has(n1)&&rc.pending.includes(A),'cleanup with unreadable references: nothing removed, pending');
 // (5) sweep ordered + paged
 t=mk();for(let k=0;k<230;k++){const id='bbbbbbbb-0000-0000-0000-'+String(k).padStart(12,'0');const nm=U+'/s'+k+'.webp';t.st.tables.media_posts.push({id,user_id:U,visibility:'private',media_url:base+nm,thumbnail_url:null});t.st.buckets['media-private'].add(nm)}
 rc=await M.doReconcile(t.admin,U);ok(rc.next===null&&!rc.pending.length,'sweep over 230 hidden rows completes (ordered, paged) with no cursor left');
 t=mk();for(let k=0;k<650;k++){const id='bbbbbbbb-0000-0000-0000-'+String(k).padStart(12,'0');const nm=U+'/s'+k+'.webp';t.st.tables.media_posts.push({id,user_id:U,visibility:'private',media_url:base+nm,thumbnail_url:null});t.st.buckets['media-private'].add(nm)}
 t.st.buckets.media.add(U+'/s640.webp');t.st.buckets['media-private'].delete(U+'/s640.webp');
 rc=await M.doReconcile(t.admin,U);ok(typeof rc.next==='string'&&rc.next.endsWith('000000000499'),'large owner: first call stops at the work budget and returns a cursor');
 ok(t.st.buckets.media.has(U+'/s640.webp'),'row past the budget not yet examined');
 rc=await M.doReconcile(t.admin,U,rc.next);ok(rc.next===null&&t.st.buckets['media-private'].has(U+'/s640.webp')&&!t.st.buckets.media.has(U+'/s640.webp'),'second call with the cursor finishes the sweep and heals the later row');

 // ===== v6 (attacker v4 report + Max e173b663 hold) =====
 const pubU=(k)=>base+k;
 function rawPost(st,id,urls,vis='public',uid=U){st.tables.media_posts.push({id,user_id:uid,visibility:vis,media_url:urls[0],thumbnail_url:urls[1]||null});for(const u of urls){const k=decodeURIComponent(u.split('/object/public/media/')[1]);st.buckets[vis==='public'?'media':'media-private'].add(k)}}
 const oid=(p,i)=>p+'0000-0000-0000-'+String(i).padStart(12,'0');
 { const k=`profile-media/${U}/media-1.jpg`;let t=mk();rawPost(t.st,A,[pubU(k)]);let r=await M.doSet(t.admin,U,[A],'private');
   ok(r.updated[0]===A&&t.st.buckets['media-private'].has(k)&&!t.st.buckets.media.has(k)&&!r.unmanaged.length,'live shape profile-media/<uid>/media-1.jpg: file moves private');
   t=mk();rawPost(t.st,A,[pubU(`profile-media%2F${U}%2Fmedia-2.jpg`)]);r=await M.doSet(t.admin,U,[A],'private');
   ok(t.st.buckets['media-private'].has(`profile-media/${U}/media-2.jpg`),'URL-encoded owned key (%2F) is decoded and moves private');
   t=mk();rawPost(t.st,A,[pubU('kickstarter%2Ffoo.jpg')]);r=await M.doSet(t.admin,U,[A],'private');
   ok(r.updated[0]===A&&r.unmanaged.length===1&&r.unmanaged[0].id===A&&r.unmanaged[0].files===1&&t.st.buckets.media.has('kickstarter/foo.jpg')&&t.st.log.length===0,'foreign/unowned key: row hidden, file untouched, reported in unmanaged');
   t=mk();rawPost(t.st,A,[pubU(`profile-media/${U}/../other/x.jpg`)]);r=await M.doSet(t.admin,U,[A],'private');ok(r.unmanaged.length===1&&t.st.log.length===0,'.. segment key is never owned');
 }
 { const k=`profile-media/${U}/media-1.jpg`;let t=mk();rawPost(t.st,A,[pubU(k)]);
   for(let i=0;i<60;i++){const o=oid('bbbbbbbb-',i);rawPost(t.st,oid('cccccccc-',i),[pubU(`profile-media/${o}/media-1.jpg`)],'public',o)}
   let r=await M.doSet(t.admin,U,[A],'private');
   ok(r.updated[0]===A&&!r.pending.length&&t.st.buckets['media-private'].has(k),'60 other rows share basename media-1.jpg: no shared_check_failed, exact key moves private');
   t=mk();const fk=`${U}/fallback-1.mp4`;rawPost(t.st,A,[pubU(fk)]);for(let i=0;i<130;i++){const o=oid('dddddddd-',i);rawPost(t.st,oid('eeeeeeee-',i),[pubU(`${o}/fallback-1.mp4`)],'public',o)}
   r=await M.doSet(t.admin,U,[A],'private');ok(r.updated[0]===A&&t.st.buckets['media-private'].has(fk),'130 rows sharing fallback-1.mp4 basename: no false shared');
   t=mk();rawPost(t.st,A,[pubU(k)]);for(let i=0;i<60;i++){const o=oid('bbbbbbbb-',i);rawPost(t.st,oid('cccccccc-',i),[pubU(`profile-media/${o}/media-1.jpg`)],'public',o)}
   const d=await M.doDelete(t.admin,U,[A]);ok(d.deleted[0]===A&&!d.cleanup_pending.length&&!t.st.buckets.media.has(k),'delete with 60 same-basename rows: file removed');
   t=mk();rawPost(t.st,A,[pubU(k)]);rawPost(t.st,B,[pubU(`profile-media%2F${U}%2Fmedia-1.jpg`)]);r=await M.doSet(t.admin,U,[A],'private');
   ok(r.shared.length===1&&t.st.buckets.media.has(k),'same full key (encoded form) used by a visible post: stays public, shared reported');
   t=mk();rawPost(t.st,A,[pubU(k)]);rawPost(t.st,B,[pubU(k)],'private');t.st.buckets['media-private'].delete(k);r=await M.doSet(t.admin,U,[A],'private');
   ok(!r.shared.length&&t.st.buckets['media-private'].has(k),'other referencing post already hidden: file moves private');
 }
 for(let rep=0;rep<3;rep++){ const t=mk();post(t.st,A,[n1]);post(t.st,B,[n1]);
   await Promise.all([M.doSet(t.admin,U,[A],'private'),M.doSet(t.admin,U,[B],'private')]);
   ok(t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1)&&t.st.tables.media_posts.every(p=>p.visibility==='private'),'concurrent hide of A and B sharing a file: file ends private (run '+rep+')'); }
 { const t=mk();post(t.st,A,[n1]);post(t.st,B,[n1]);await M.doSet(t.admin,U,[A],'private');ok(t.st.buckets.media.has(n1),'hide A only while B visible: still public');await M.doSet(t.admin,U,[B],'private');ok(t.st.buckets['media-private'].has(n1)&&!t.st.buckets.media.has(n1),'then hide B: moves private');}
 { const t=mk();post(t.st,A,[n1]);post(t.st,B,[n1]);const [d1,d2]=await Promise.all([M.doDelete(t.admin,U,[A]),M.doDelete(t.admin,U,[B])]);
   ok(!t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1)&&d1.deleted.length+d2.deleted.length===2,'concurrent delete of A and B sharing a file: file not orphaned');
   const t2=mk();post(t2.st,A,[n1]);post(t2.st,B,[n1]);await M.doDelete(t2.admin,U,[A]);ok(t2.st.buckets.media.has(n1),'delete A while B exists: file kept');await M.doDelete(t2.admin,U,[B]);ok(!t2.st.buckets.media.has(n1),'then delete B: file removed'); }
 { const t=mk();post(t.st,A,[n1]);const [r1,r2]=await Promise.all([M.doSet(t.admin,U,[A],'private'),M.doSet(t.admin,U,[A],'private')]);
   const cnt=(r)=>r.updated.length+r.pending.length+r.superseded.length;
   ok(!r1.failed.length&&!r2.failed.length&&cnt(r1)===1&&cnt(r2)===1,'double tap: neither request reports failed (superseded is its own list)');
   ok(t.st.buckets['media-private'].has(n1)&&t.st.tables.media_posts[0].visibility==='private','double tap: final state hidden + private'); }
 { // serialized handler path: older slow hide cannot be overtaken by a newer unhide (in-flight supersession)
   for(const slow of ['move','journal']){ const t=mk();post(t.st,A,[n1]);
     if(slow==='move'){const f=t.admin.storage.from;t.admin.storage.from=(b)=>{const o=f(b);const mv=o.move;o.move=async(...a)=>{await new Promise(r=>setTimeout(r,25));return mv(...a)};return o}}
     else {const f=t.admin.from;t.admin.from=(tb)=>{const a=f(tb);if(tb==='media_visibility_journal'){const ins=a.insert;a.insert=(x)=>{const y=ins(x);const th=y.then;y.then=(res)=>setTimeout(()=>th(res),15);return y}}return a}}
     const [r1,r2]=await Promise.all([M.serial(U,()=>M.doSet(t.admin,U,[A],'private')),M.serial(U,()=>M.doSet(t.admin,U,[A],'public'))]);
     const v=t.st.tables.media_posts[0].visibility;
     ok(v==='public'&&t.st.buckets.media.has(n1)&&!t.st.buckets['media-private'].has(n1)&&r2.updated.includes(A),'in-flight supersession ('+slow+'): newer unhide reports done only when the row is public AND the file is public'); } }
 { const src=(await import('node:fs')).readFileSync('./media-visibility.index.ts','utf8');ok(!/\[0-9a-f-\]\{36\}/.test(src),'no loose 36-char uuid regex left');
   const m=src.match(/const UUID = (\/.*\/i);/);const R=eval(m[1]);ok(R.test('aaaaaaaa-0000-0000-0000-000000000001')&&!R.test('-'.repeat(36))&&!R.test('0'.repeat(36)),'uuid regex rejects 36 dashes and undashed'); }
 { const t=mk({refErr:true});post(t.st,A,[n1]);let r=await M.doSet(t.admin,U,[A],'private');ok(r.pending[0]&&r.pending[0].reason==='shared_check_failed'&&t.st.buckets.media.has(n1)&&t.st.tables.media_posts[0].visibility==='private','503 on reference read: hidden row, file stays public, pending shared_check_failed');
   t.st.o.refErr=false;await M.doReconcile(t.admin,U);ok(t.st.buckets['media-private'].has(n1),'reconcile heals it after the 503 clears'); }
 { // journal read error: unknown, never an empty pending
   const t=mk();post(t.st,A,[n1],'private');const f=t.admin.from;t.admin.from=(tb)=>{const a=f(tb);if(tb==='media_visibility_journal'){const sel=a.select;a.select=(...x)=>{const y=sel(...x);y.then=(res)=>res({data:null,error:{message:'jdown'}});return y}}return a};
   const rc=await M.doReconcile(t.admin,U);ok(rc.unknown===true&&rc.pending.length>0,'journal read error: reconcile answers unknown + pending, not an empty success'); }
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})();
