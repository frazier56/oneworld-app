// HTTP bridge over a REAL Postgres (BDB) + static files for the REAL-Chrome harness. rdhold: the page `pid`'s combined profile read is held (mode before = server receives it late and runs it late; after = runs it now, response arrives late).
import http from "http";import fs from "fs";import {makeC,sql} from "./pgc18.mjs";
const U="u1",DB=process.env.BDB||"t18d",ROOT=process.env.ROOT||"/tmp/v18w/hx",PORT=+(process.env.BPORT||56318);let C=makeC(DB);const S={hold:false,held:false,gate:null,failRead:false};
const send=(res,o)=>{res.writeHead(200,{"content-type":"application/json","access-control-allow-origin":"*"});res.end(JSON.stringify(o))};
C._st.hold=async op=>{if(S.hold&&op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])){S.hold=false;S.held=true;await new Promise(r=>{S.gate=r});S.held=false}if(S.holdCat&&op[0]==="update"&&"profession_category"in op[1]){S.holdCat=false;S.held=true;await new Promise(r=>{S.gate=r});S.held=false}};
const MIME={".html":"text/html",".js":"text/javascript"};
http.createServer(async(req,res)=>{if(req.method==="GET"){const f=ROOT+(req.url.split("?")[0]==="/"?"/index.html":req.url.split("?")[0]);try{const d=fs.readFileSync(f);res.writeHead(200,{"content-type":MIME[f.slice(f.lastIndexOf("."))]||"text/plain"});res.end(d)}catch{res.writeHead(404);res.end("nf")}return}
 if(req.method==="OPTIONS")return send(res,{});let b="";for await(const c of req)b+=c;const q=b?JSON.parse(b):{};const p=req.url;
 try{
 if(p==="/seed"){await sql(DB,"delete from public.profiles where id=$1",[U]);await sql(DB,"insert into public.profiles(id,full_name,job_title,bio,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5,$6,$7)",[U,q.name||"Old Name",q.title,q.bio||"I do good work for people in my city.",q.cat,!!q.man,!!q.stale]);await sql(DB,"update public.profiles set profession_row_version=3 where id=$1",[U]);Object.assign(S,{hold:false,held:false,failRead:false,holdCat:false,rdPid:null});return send(res,{ok:1})}
 if(p==="/ctl"){Object.assign(S,q);return send(res,{ok:1})}
 if(p==="/state")return send(res,{held:S.held});
 if(p==="/release"){S.gate&&S.gate();return send(res,{ok:1})}
 if(p==="/row")return send(res,(await sql(DB,"select full_name as name,bio,job_title as title,profession_category as cat,profession_category_manual as man,profession_row_version::text as ver,profession_save_nonce as nonce from public.profiles where id=$1",[U]))[0]);
 if(p==="/select"){const prof=/profession_row_version/.test(q.cols||"");
   if(S.failRead&&prof)return send(res,{data:null,error:{code:"503",message:"service unavailable"}});
   if(S.rdPid&&q.pid===S.rdPid&&prof){S.rdN=(S.rdN||0)+1;if(S.rdMode!=="after")await S.rdP;const r=await C.from("profiles").select(q.cols).eq("id",U).maybeSingle();if(S.rdMode==="after")await S.rdP;return send(res,r)}
   return send(res,await C.from("profiles").select(q.cols).eq("id",U).maybeSingle())}
 if(p==="/rdhold"){S.rdPid=q.hpid;S.rdMode=q.mode||"before";S.rdN=0;S.rdP=new Promise(r=>{S.rdRel=r});return send(res,{ok:1})}
 if(p==="/rdrelease"){S.rdRel&&S.rdRel();S.rdPid=null;return send(res,{ok:1})}
 if(p==="/rdstate")return send(res,{n:S.rdN||0});
 if(p==="/update"){let o=C.from("profiles").update(q.obj).eq("id",U);if(q.ret)o=o.select(q.ret);const calls=C._st.calls;return send(res,await o)}
 if(p==="/calls"){const w=C._st.calls.filter(c=>c[0]==="update").map(c=>Object.keys(c[1]));C._st.calls.length=0;return send(res,{w})}
 if(p==="/invoke")return send(res,await C.functions.invoke(q.name,{body:q.body}));
 }catch(e){send(res,{data:null,error:{code:"BRIDGE",message:String(e)}})}}).listen(PORT,"127.0.0.1",()=>console.log("bridge up"));
