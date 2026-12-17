const fs=require('fs');const s=fs.readFileSync('index_new.js','utf8');
const a=s.indexOf('const owPubRe='), b=s.indexOf('async function jE(e,t=500){');
const helper=s.slice(a,b);
const vi=s.indexOf('owVis=async v=>{'); const ve=s.indexOf('};',s.indexOf('owSetSel(null)}',vi))+1; const owVisSrc=s.slice(vi,s.indexOf('owSetSel(null)}};',vi)+'owSetSel(null)}};'.length);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const UID='u1',OTHER='u2';const base='https://x.supabase.co/storage/v1/object/public/media/';
function mk(opts={}){
 const calls=[];let listeners=[];
 const C={storage:{from:(bk)=>({createSignedUrls:async(names,t)=>{calls.push(['signs',bk,names,t]);if(opts.signErr)return{data:null,error:{message:'boom'}};return{data:names.map(n=>({path:n,signedUrl:'https://x/sign/media-private/'+n+'?token=T'})),error:null}},createSignedUrl:async(n,t)=>{calls.push(['sign1',bk,n,t]);if(opts.signErr)return{data:null,error:{message:'boom'}};return{data:{signedUrl:'https://x/sign/media-private/'+n+'?token=T'},error:null}}})},
  auth:{getSession:async()=>({data:{session:opts.noSession?null:{user:{id:UID}}}})},
  functions:{invoke:async(n,{body})=>{calls.push(['fn',n,body]);if(opts.fnThrow)throw new Error('net');if(opts.fnErr)return{data:null,error:{message:'500'}};return{data:{updated:opts.partial?body.ids.slice(0,1):body.ids,failed:[]},error:null}}}};
 const document={addEventListener:(t,f,c)=>listeners.push([t,f,c])};
 const f=new Function('C','document',helper+';return {owSign,owImgErr,owNm,listeners:()=>0}');
 const r=f(C,document);r.calls=calls;r.listeners=listeners;return r}
(async()=>{
 let t=mk();
 ok(t.listeners.length===1&&t.listeners[0][0]==='error'&&t.listeners[0][2]===true,'capture error listener registered');
 const pub={id:'p1',visibility:'public',media_url:base+UID+'/a.webp',thumbnail_url:null,items:[{media_url:base+UID+'/a.webp',thumbnail_url:base+UID+'/a.webp'}]};
 const hid={id:'p2',visibility:'private',media_url:base+UID+'/b.webp?x=1#f',thumbnail_url:base+UID+'/bt.webp',items:[{media_url:base+UID+'/b.webp?x=1#f',thumbnail_url:'https://img.instagram.com/z.jpg'},{media_url:base+UID+'/c%20d.mp4',thumbnail_url:null}]};
 const arch={id:'p3',visibility:'archived',media_url:'https://ext.example/q.jpg',thumbnail_url:null,items:[]};
 let out=await t.owSign([pub,hid,arch]);
 ok(out[0]===pub,'public post object untouched (same ref)');
 ok(out[1].media_url.startsWith('https://x/sign/media-private/'+UID+'/b.webp')&&out[1].media_url.includes('token=T'),'hidden main url signed (query/fragment stripped to object name)');
 ok(out[1].thumbnail_url.includes('/bt.webp'),'hidden thumb signed');
 ok(out[1].items[0].thumbnail_url==='https://img.instagram.com/z.jpg','external thumb untouched');
 ok(out[1].items[1].media_url.includes('c d.mp4'),'space-encoded name decoded for signing');
 ok(out[2].media_url==='https://ext.example/q.jpg','external hidden url untouched');
 const sc=t.calls.filter(c=>c[0]==='signs');ok(sc.length===1&&sc[0][1]==='media-private'&&sc[0][3]===3600,'one batch call, private bucket, 3600s expiry');
 t=mk();out=await t.owSign([pub]);ok(t.calls.length===0,'all-public list makes zero sign calls (public posts load exactly as before)');
 t=mk({signErr:true});out=await t.owSign([pub,hid]);ok(out.length===2&&out[1].media_url===hid.media_url,'sign failure returns data unchanged, never wipes or throws');
 // error handler
 const mkEl=(src,tag='IMG')=>({tagName:tag,src,currentSrc:src,dataset:{},parentElement:null});
 t=mk();let el=mkEl(base+UID+'/b.webp');await t.owImgErr({target:el});await new Promise(r=>setTimeout(r,10));
 ok(el.src.includes('/sign/media-private/'+UID+'/b.webp'),'own broken public url -> signed link swapped in');
 el.src=base+UID+'/b.webp';await t.owImgErr({target:el});await new Promise(r=>setTimeout(r,10));ok(el.src===base+UID+'/b.webp','second error on same element does not loop');
 t=mk();el=mkEl(base+OTHER+'/b.webp');await t.owImgErr({target:el});await new Promise(r=>setTimeout(r,10));ok(el.src===base+OTHER+'/b.webp'&&!t.calls.length,"other member's file: no signing attempted, stays denied");
 t=mk({noSession:true});el=mkEl(base+UID+'/b.webp');await t.owImgErr({target:el});await new Promise(r=>setTimeout(r,10));ok(el.src===base+UID+'/b.webp','signed out: nothing signed');
 t=mk();el=mkEl('https://ext/x.jpg');await t.owImgErr({target:el});ok(!t.calls.length,'external url ignored');
 t=mk();el=mkEl('https://x/sign/media-private/'+UID+'/b.webp?token=T');await t.owImgErr({target:el});ok(!t.calls.length,'expired signed link (not public path) does not match; handled by reload re-sign');
 t=mk({signErr:true});el=mkEl(base+UID+'/b.webp');await t.owImgErr({target:el});await new Promise(r=>setTimeout(r,10));ok(el.src===base+UID+'/b.webp','sign error leaves element as is');
 await t.owImgErr({target:{tagName:'DIV'}});await t.owImgErr({});ok(true,'non-media targets ignored');
 // owVis
 async function runVis(opts,sel){const C=mk(opts);const st={bz:{current:false},busy:[],msg:[],vm:[],sel:[]};
  const f=new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s','o','let '+owVisSrc.replace(/^owVis=/,'owVis=')+';return owVis;');
  const vis=f(C.calls?{...C0(C)}:null,null);return vis}
 function C0(){return null}
 async function vis(opts,sel,v){const t=mk(opts);const owBz={current:false};const rec={busy:[],msg:[],vm:{},sel:'unset'};
  const f=new Function('C','owBz','owSel','owSetBusy','owSetMsg','owSetVm','owSetSel','u','s','o',owVisSrc.replace(/^owVis=/,'let owVis=')+';return owVis;');
  const C={functions:{invoke:async(n,x)=>{t.calls.push(['fn',n,x.body]);if(opts.fnThrow)throw new Error('net');if(opts.fnErr)return{data:null,error:{message:'500'}};return{data:{updated:opts.partial?x.body.ids.slice(0,1):x.body.ids,failed:[]},error:null}}}};
  const fn=f(C,owBz,sel,x=>rec.busy.push(x),m=>rec.msg.push(m),fnv=>{rec.vm=fnv(rec.vm)},x=>{rec.sel=x},(_,en,es)=>en,'en','u1');
  if(opts.dbl){await Promise.all([fn(v),fn(v)])}else await fn(v);return {rec,calls:t.calls,owBz}}
 let r=await vis({},['a','b'],'private');ok(r.calls.length===1&&r.calls[0][1]==='media-visibility'&&r.calls[0][2].visibility==='private','success: one function call with ids+visibility');
 r=await vis({dbl:true},['a'],'private');ok(r.calls.length===1,'double tap: one function call only');
 r=await vis({},['a','b'],'private');ok(r.rec.vm.a==='private'&&r.rec.vm.b==='private'&&r.rec.sel===null,'success updates flags and clears selection');
 r=await vis({fnErr:true},['a'],'archived');ok(r.rec.msg.some(m=>m&&/Nothing was lost/.test(m))&&Object.keys(r.rec.vm).length===0&&r.rec.sel==='unset','function error: flags unchanged, selection kept, message says nothing lost');
 r=await vis({fnThrow:true},['a'],'archived');ok(r.rec.msg.some(m=>m&&/Nothing was lost/.test(m))&&Object.keys(r.rec.vm).length===0,'network throw: same safe outcome');
 r=await vis({partial:true},['a','b'],'private');ok(r.rec.vm.a==='private'&&!r.rec.vm.b&&r.rec.msg.some(m=>m),'partial: only confirmed posts flagged, message shown');
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0)})();
