import * as M from './mv.mts';
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://x.supabase.co':'k'}};
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const U='11111111-1111-1111-1111-111111111111';
function mk(o={}){
 const st={buckets:{media:new Set(),'media-private':new Set()},tables:{media_posts:[],media_post_items:[],media_visibility_journal:[]},legacy:new Set(),log:[],o};
 const fail=(k)=>{const f=st.o[k];if(!f)return false;if(typeof f==='number'){if(f>0){st.o[k]=f-1;return true}return false}return true};
 const storage={from:b=>({
  list:async(dir,opt)=>{ if(fail('listErr')) return {data:null,error:{message:'400 bad'}}; if(st.o.listAfterMove&&st.moved){st.o.listAfterMove--; if(st.o.listAfterMove===0){return {data:null,error:{message:'meta'}}}}
    const out=[...st.buckets[b]].filter(n=>n.startsWith(dir+'/')&&n.slice(dir.length+1).includes(opt.search)).map(n=>({name:n.slice(dir.length+1)}));return{data:out,error:null}},
  move:async(n,_,{destinationBucket:d})=>{ if(fail('moveErr')) return{data:null,error:{message:'move boom'}}; st.buckets[b].delete(n);st.buckets[d].add(n);st.moved=true;st.log.push(['move',n,b,d]);return{data:{},error:null}},
  remove:async(ns)=>{ if(fail('removeErr')) return{data:null,error:{message:'rm boom'}}; for(const n of ns){st.buckets[b].delete(n)}st.log.push(['remove',b,ns]);return{data:ns,error:null}}})};
 const q=(t)=>{let rows=st.tables[t],f=[],op='sel',patch=null;const api={
  select:()=>api,eq:(c,v)=>(f.push(r=>r[c]===v),api),neq:(c,v)=>(f.push(r=>r[c]!==v),api),in:(c,v)=>(f.push(r=>v.includes(r[c])),api),limit:()=>api,
  not:(c,_,v)=>{const ids=v.replace(/[()]/g,'').split(',');f.push(r=>!ids.includes(r[c]));return api},
  or:(s)=>{const m=[...s.matchAll(/(\w+)\.ilike\.%\/(.*?)(?:,|$)/g)];f.push(r=>m.some(x=>r[x[1]]&&r[x[1]].toLowerCase().endsWith('/'+x[2].replace(/\\/g,'').toLowerCase())));return api},
  update:(p)=>{op='upd';patch=p;return api},delete:()=>{op='del';return api},insert:(r)=>{op='ins';patch=r;return api},single:()=>api,
  then:(res)=>{ if(t==='media_posts'&&op==='upd'&&st.o.flagErr) return res({data:null,error:{message:'x'}});
    if(t==='media_visibility_journal'&&st.o.journalErr&&(op==='ins'||op==='upd')&&st.o.journalErr--){ return res({data:null,error:{message:'jx'}})}
    let m=rows.filter(r=>f.every(x=>x(r)));
    if(op==='ins'){const r={id:'j'+(rows.length+1),...patch};rows.push(r);return res({data:r,error:null})}
    if(op==='upd'){m.forEach(r=>Object.assign(r,patch));return res({data:m,error:null})}
    if(op==='del'){st.tables[t]=rows.filter(r=>!m.includes(r));rows=st.tables[t];return res({data:m,error:null})}
    return res({data:m,error:null})}};return api};
 const admin={storage,from:q};return {admin,st};
}
globalThis.fetch=async(url,{method})=>{const n=decodeURIComponent(url.split('/object/public/media/')[1]);return {status:globalThis.__legacy.has(n)?200:400}};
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
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})();
