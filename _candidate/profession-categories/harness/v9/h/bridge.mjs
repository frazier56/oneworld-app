import http from "http";import {makeC,sql} from "../t/pgc.mjs";
const U="u1";let C=makeC("t9");
const send=(res,o)=>{res.writeHead(200,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*"});res.end(JSON.stringify(o))};
http.createServer(async(req,res)=>{if(req.method==="OPTIONS")return send(res,{});let b="";for await(const c of req)b+=c;const q=b?JSON.parse(b):{};const p=req.url;
 try{
 if(p==="/seed"){await sql("t9","delete from public.profiles where id=$1",[U]);await sql("t9","insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,q.title,q.cat,!!q.man,!!q.stale]);C._pool.end();C=makeC("t9");return send(res,{ok:1})}
 if(p==="/ctl"){Object.assign(C._st,q);return send(res,{ok:1})}
 if(p==="/row"){return send(res,(await sql("t9","select job_title as title,profession_category as cat,profession_category_manual as man,profession_category_stale as stale from public.profiles where id=$1",[U]))[0])}
 if(p==="/select"){const r=await C.from("profiles").select(q.cols).eq("id",U).maybeSingle();return send(res,r)}
 if(p==="/update"){const r=await C.from("profiles").update(q.obj).eq("id",U);return send(res,r)}
 if(p==="/invoke"){const r=await C.functions.invoke(q.name,{body:q.body});return send(res,r)}
 }catch(e){send(res,{data:null,error:{code:"BRIDGE",message:String(e)}})}}).listen(55590,"127.0.0.1",()=>console.log("bridge up"));
