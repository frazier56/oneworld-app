// HTTP bridge over a REAL Postgres (DB env) + static files. holdFirst: the first title-only update is received by the server and held until /release.
import http from "http";import fs from "fs";import {makeC,sql} from "./pgc16.mjs";
const U="u1",DB=process.env.BDB||"t15c",ROOT=process.env.ROOT||"/tmp/v16w/hx";let C=makeC(DB);const S={hold:false,held:false,gate:null,failCat:false,failCatToken:0};
const send=(res,o)=>{res.writeHead(200,{"content-type":"application/json","access-control-allow-origin":"*"});res.end(JSON.stringify(o))};
const hook=()=>{C._st.hold=async op=>{if(S.hold&&op[0]==="update"&&"job_title"in op[1]&&!("profession_category"in op[1])){S.hold=false;S.held=true;await new Promise(r=>{S.gate=r});S.held=false}if(S.holdCat&&op[0]==="update"&&"profession_category"in op[1]){S.holdCat=false;S.held=true;await new Promise(r=>{S.gate=r});S.held=false}};C._st.failWrite=o=>S.failCat&&"profession_category"in o};hook();
const MIME={".html":"text/html",".js":"text/javascript"};
http.createServer(async(req,res)=>{if(req.method==="GET"){const f=ROOT+(req.url.split("?")[0]==="/"?"/index.html":req.url.split("?")[0]);try{const d=fs.readFileSync(f);res.writeHead(200,{"content-type":MIME[f.slice(f.lastIndexOf("."))]||"text/plain"});res.end(d)}catch{res.writeHead(404);res.end("nf")}return}
 if(req.method==="OPTIONS")return send(res,{});let b="";for await(const c of req)b+=c;const q=b?JSON.parse(b):{};const p=req.url;
 try{
 if(p==="/seed"){await sql(DB,"delete from public.profiles where id=$1",[U]);await sql(DB,"insert into public.profiles(id,job_title,bio,profession_category,profession_category_manual,profession_category_stale) values($1,$2,'I do good work for people in my city.',$3,$4,$5)",[U,q.title,q.cat,!!q.man,!!q.stale]);Object.assign(S,{hold:false,held:false,failCat:false,holdCat:false,rdPid:null});return send(res,{ok:1})}
 if(p==="/ctl"){Object.assign(S,q);return send(res,{ok:1})}
 if(p==="/state")return send(res,{held:S.held,tok:S.heldTok});
 if(p==="/release"){S.gate&&S.gate();return send(res,{ok:1})}
 if(p==="/row")return send(res,(await sql(DB,"select job_title as title,profession_category as cat,profession_category_manual as man,profession_row_version::text as ver,profession_save_nonce as nonce from public.profiles where id=$1",[U]))[0]);
 if(p==="/select"){if(S.rdPid&&q.pid===S.rdPid&&/profession_row_version/.test(q.cols||"")){S.rdN=(S.rdN||0)+1;await S.rdP}return send(res,await C.from("profiles").select(q.cols).eq("id",U).maybeSingle())}
 if(p==="/rdhold"){S.rdPid=q.pid;S.rdN=0;S.rdP=new Promise(r=>{S.rdRel=r});return send(res,{ok:1})}
 if(p==="/rdrelease"){S.rdRel&&S.rdRel();S.rdPid=null;return send(res,{ok:1})}
 if(p==="/rdstate")return send(res,{n:S.rdN||0});
 if(p==="/update"){let o=C.from("profiles").update(q.obj).eq("id",U);if(q.ret)o=o.select(q.ret);return send(res,await o)}
 if(p==="/invoke")return send(res,await C.functions.invoke(q.name,{body:q.body}));
 }catch(e){send(res,{data:null,error:{code:"BRIDGE",message:String(e)}})}}).listen(56226,"127.0.0.1",()=>console.log("bridge up"));
