import http from "http";import {makeC,sql} from "../t/pgc.mjs";
const U="u1",DB=process.env.BDB||"t11";let C=makeC(DB);
const send=(res,o)=>{res.writeHead(200,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*"});res.end(JSON.stringify(o))};
const setHook=()=>{C._st.hook=async op=>{if(C._st.holdRB){if(op[0]==='update'&&'profession_category'in op[1])C._st.wrote=true;else if(op[0]==='select'&&C._st.wrote&&/profession_category/.test(op[1])){C._st.holdRB=false;C._st.held=true;await new Promise(r=>{C._st.rel=r});C._st.held=false}}if(C._st.holdInit&&op[0]==='update'&&'job_title'in op[1]&&!('profession_category'in op[1])){C._st.holdInit=false;C._st.heldInit=true;await new Promise(r=>{C._st.relI=r});C._st.heldInit=false}const b=C._st.bCommit;if(b&&op[0]==="update"&&(b.when==="category"?"profession_category"in op[1]:b.when==="title"?"job_title"in op[1]:false)){C._st.bCommit=null;await sql(DB,"update public.profiles set profession_category=$1,profession_category_manual=true where id=$2",[b.cat,U]);if(b.then)Object.assign(C._st,b.then)}}};setHook();
http.createServer(async(req,res)=>{if(req.method==="OPTIONS")return send(res,{});let b="";for await(const c of req)b+=c;const q=b?JSON.parse(b):{};const p=req.url;
 try{
 if(p==="/seed"){await sql(DB,"delete from public.profiles where id=$1",[U]);await sql(DB,"insert into public.profiles(id,job_title,profession_category,profession_category_manual,profession_category_stale) values($1,$2,$3,$4,$5)",[U,q.title,q.cat,!!q.man,!!q.stale]);C._pool.end();C=makeC(DB);setHook();return send(res,{ok:1})}
 if(p==="/releaseInit"){C._st.relI&&C._st.relI();return send(res,{ok:1})}
 if(p==="/release"){C._st.rel&&C._st.rel();return send(res,{ok:1})}
 if(p==="/ctl"){Object.assign(C._st,q);return send(res,{ok:1})}
 if(p==="/other"){await sql(DB,"update public.profiles set profession_category=$1,profession_category_manual=true where id=$2",[q.cat,U]);return send(res,{ok:1})}
 if(p==="/row"){return send(res,(await sql(DB,"select job_title as title,profession_category as cat,profession_category_manual as man,profession_category_stale as stale from public.profiles where id=$1",[U]))[0])}
 if(p==="/select"){const r=await C.from("profiles").select(q.cols).eq("id",U).maybeSingle();return send(res,r)}
 if(p==="/update"){const r=await C.from("profiles").update(q.obj).eq("id",U);return send(res,r)}
 if(p==="/invoke"){const r=await C.functions.invoke(q.name,{body:q.body});return send(res,r)}
 }catch(e){send(res,{data:null,error:{code:"BRIDGE",message:String(e)}})}}).listen(56124,"127.0.0.1",()=>console.log("bridge up"));
