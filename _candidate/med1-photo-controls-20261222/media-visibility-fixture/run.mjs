// Local mocked fixture for media-visibility v5.1. No network, no real members. Run: node --experimental-strip-types run.mjs <core.ts>
import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import {pathToFileURL} from 'node:url';
const src=path.resolve(process.argv[2]||'core.pinned.ts');
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://mock.invalid':'mock'}};
const M=await import(pathToFileURL(src));
console.log('function: media-visibility v5.1, platform version 19');console.log('core.ts sha256:',crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex'));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const OWN='11111111-1111-4111-8111-111111111111',VIEW='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-0000-4000-8000-000000000001',P2='aaaaaaaa-0000-4000-8000-000000000002';
const N=OWN+'/photo.webp',T=OWN+'/photo-t.webp',url=n=>'https://mock.invalid/storage/v1/object/public/media/'+n;
function world(){const B={media:new Set([N,T]),'media-private':new Set()},DB={media_posts:[{id:P,user_id:OWN,media_url:url(N),thumbnail_url:url(N),visibility:'public'}],media_post_items:[],media_visibility_journal:[]};const f={move:0,serve:null};let j=0;
 const q=t=>{const F=[];let op='sel',v,lim,off=0,ord;const m=()=>{let r=DB[t].filter(x=>F.every(g=>g(x)));if(ord)r=[...r].sort((a,b)=>a[ord]<b[ord]?-1:1);return lim?r.slice(0,lim):r};
  const run=()=>{if(op==='ins'){const r={id:'j'+(++j),...structuredClone(v)};DB[t].push(r);return{data:r,error:null}}const r=m();if(op==='upd')r.forEach(x=>Object.assign(x,structuredClone(v)));if(op==='del')DB[t]=DB[t].filter(x=>!r.includes(x));return{data:structuredClone(r),error:null}};
  const A={select:()=>A,eq:(c,x)=>(F.push(r=>r[c]===x),A),neq:(c,x)=>(F.push(r=>r[c]!==x),A),in:(c,x)=>(F.push(r=>x.includes(r[c])),A),gt:(c,x)=>(F.push(r=>r[c]>x),A),ilike:(c,x)=>{const n=x.slice(1,-1).replace(/\\/g,'').toLowerCase();F.push(r=>(r[c]||'').toLowerCase().includes(n));return A},limit:n=>(lim=n,A),order:c=>(ord=c,A),single:()=>A,update:x=>(op='upd',v=x,A),insert:x=>(op='ins',v=x,A),delete:()=>(op='del',A),then:(a,b)=>Promise.resolve(run()).then(a,b)};return A};
 const storage={from:b=>({list:async(d,o)=>({data:[...B[b]].filter(n=>n.startsWith(d+'/')&&n.includes(o.search)).slice(o.offset||0,(o.offset||0)+(o.limit||100)).map(n=>({name:n.slice(d.length+1)})),error:null}),move:async(a,_,o)=>{if(f.move-->0)return{data:null,error:{message:'mock move failure'}};B[b].delete(a);B[o.destinationBucket].add(a);return{data:{},error:null}},remove:async ns=>{ns.forEach(n=>B[b].delete(n));return{data:ns,error:null}}})};
 globalThis.fetch=async u=>{const n=decodeURIComponent(String(u).split('/object/public/media/')[1]);return{status:f.serve||(B.media.has(n)?200:400)}};
 return{B,DB,f,admin:{from:q,storage},pub:n=>B.media.has(n),prv:n=>B['media-private'].has(n)}}
let w,r;
w=world();r=await M.doSet(w.admin,VIEW,[P],'private');ok(r.failed[0]?.reason==='not_found'&&w.pub(N)&&w.pub(T),'a viewer cannot hide the owner\'s photo');
for(const v of['private','archived']){w=world();r=await M.doSet(w.admin,OWN,[P],v);ok(r.updated[0]===P&&w.DB.media_posts[0].visibility===v,`hide (${v}): row hidden`);ok(!w.pub(N)&&w.prv(N)&&!w.pub(T)&&w.prv(T),`hide (${v}): photo AND photo-t left public storage`);ok((await fetch(url(N))).status===400&&(await fetch(url(T))).status===400,`hide (${v}): both old links refused`);
 r=await M.doSet(w.admin,OWN,[P],'public');ok(r.updated[0]===P&&w.pub(N)&&w.pub(T)&&!w.prv(N)&&!w.prv(T)&&w.DB.media_posts[0].visibility==='public',`unhide (${v}): both back, row public`)}
w=world();w.DB.media_posts[0].visibility='private';w.B.media.delete(N);w.B['media-private'].add(N);r=await M.doReconcile(w.admin,OWN);ok(r.done.includes(P)&&!w.pub(T)&&w.prv(T),'sweep: a small copy left public by the older version is moved');
r=await M.doReconcile(w.admin,OWN);ok(!r.done.length&&!r.pending.length,'sweep again: nothing to do');
w=world();w.DB.media_visibility_journal.push({id:'x',user_id:OWN,post_id:P,state:'aborted',target:'private',names:[N,T],progress:{},updated_at:'2026-12-22'});w.B.media.delete(T);w.B['media-private'].add(T);r=await M.doReconcile(w.admin,OWN);ok(r.done.includes(P)&&w.pub(T)&&!w.prv(T),'heal: public photo whose small copy was stuck private is repaired');
w=world();w.f.move=1;r=await M.doSet(w.admin,OWN,[P],'private');ok(r.pending.length===1&&!r.updated.length,'move failure: reported pending, not success');r=await M.doReconcile(w.admin,OWN);ok(r.done.includes(P)&&!w.pub(N)&&!w.pub(T),'move failure: retry finishes both files');
w=world();w.f.serve=503;r=await M.doSet(w.admin,OWN,[P],'private');ok(r.pending.length===1,'link check inconclusive: stays pending');
w=world();w.DB.media_posts.push({id:P2,user_id:OWN,media_url:url(N),thumbnail_url:null,visibility:'public'});r=await M.doSet(w.admin,OWN,[P],'private');ok(w.pub(N)&&w.pub(T)&&r.shared.length===1,'file shared with a visible post stays public and is reported');
w=world();r=await M.doDelete(w.admin,VIEW,[P]);ok(r.failed.length===1&&w.pub(N),'a viewer cannot delete');
for(const v of['public','private']){w=world();if(v!=='public')await M.doSet(w.admin,OWN,[P],v);r=await M.doDelete(w.admin,OWN,[P]);ok(r.deleted[0]===P&&!r.cleanup_pending.length&&!w.DB.media_posts.length&&!w.pub(N)&&!w.pub(T)&&!w.prv(N)&&!w.prv(T),`delete (${v}): row, photo and photo-t gone everywhere`)}
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
