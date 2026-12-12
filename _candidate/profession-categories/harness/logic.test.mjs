// Mocked-backend logic harness: runs the real patched snippet.
import fs from "fs";
const src=fs.readFileSync(new URL("../client_snippet.js",import.meta.url),"utf8");
const calls=[];let mode="ok";
const C={functions:{invoke:async(n,o)=>{calls.push(["fn",n,o.body]);if(mode==="down")throw new Error("down");return{data:{category:"events",confidence:.9},error:null}}},
 from:()=>({update:(v)=>({eq:async(k,id)=>{calls.push(["upd",v,id]);return{error:null}}})})};
const m={useState:()=>[0,()=>{}]},a={},u=(l,e,s)=>l==="es"?s:e;
const f=new Function("C","m","a","u",src+";return{owPCMatch,owPCSug,owPCSave,owPCats}");
const {owPCMatch,owPCSug,owPCSave,owPCats}=f(C,m,a,u);
let fail=0;const ok=(c,n)=>{console.log((c?"PASS ":"FAIL ")+n);if(!c)fail++};
ok(owPCats.length===16,"15 categories + Other");
ok(owPCMatch("Electricista")==="home","ES exact match, accents/case");
ok(owPCMatch("dj")==="music","EN exact match");
ok(owPCMatch("ballet teacher")===null,"unknown -> null");
ok(owPCSug("ele",false).some(s=>s.slug==="home"),"type-ahead EN");
ok(owPCSug("fotó",true).some(s=>s.slug==="photo"&&s.cat==="Fotografía y video"),"type-ahead ES, accent-insensitive");
ok(owPCSug("x",false).length===0,"no suggestions under 2 chars");
await owPCSave("u1",{job_title:"Electrician"},"en");
ok(calls.length===1&&calls[0][1].profession_category==="home","known title saved, no AI call");
calls.length=0;await owPCSave("u1",{job_title:"wedding cake sculptor"},"en");
ok(calls[0][0]==="fn"&&calls[1][1].profession_category==="events","freehand -> AI -> category saved");
calls.length=0;mode="down";await owPCSave("u1",{job_title:"wedding cake sculptor"},"es");
ok(calls.length===1&&calls[0][0]==="fn","function down: fails soft, wording untouched, no throw");
calls.length=0;await owPCSave("u1",{job_title:"x y z",__cat:"other"},"en");
ok(calls.length===2&&calls[1][1].profession_category==="other","Other + function down: saves Other, wording kept");
console.log(fail?"FAILURES "+fail:"ALL PASS");process.exit(fail?1:0);
