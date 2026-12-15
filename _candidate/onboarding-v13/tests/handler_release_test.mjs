import fs from 'fs';
const src=fs.readFileSync(process.argv[2],'utf8');
let code=src.replace(/import \{ createClient \}[^\n]*\n/,'const createClient=(...a)=>globalThis.__cc(...a);\n').replace('Deno.serve(','globalThis.__handler=(');
code=code.replace(/\}\);\s*$/,'});\n');
fs.writeFileSync('/tmp/v13w/hs/h.ts',code);
globalThis.Deno={env:{get:k=>({SUPABASE_URL:'u',SUPABASE_ANON_KEY:'a',SUPABASE_SERVICE_ROLE_KEY:'s'}[k])},serve(){}};
const db={sent_at:null,accepts:0,attempts:0,rpc:[],failNext:0,releaseFails:false};
globalThis.__cc=(url,key,opts)=>{
  const isAdmin=key==='s';
  return {
    auth:{getUser:async()=>({data:{user:{id:'u1',email:'m@x.co'}},error:null})},
    rpc:async(n)=>{db.rpc.push(n);
      if(n==='claim_welcome_email'){ if(db.sent_at===null){db.sent_at=1;return {data:true,error:null}} return {data:false,error:null}}
      if(n==='release_welcome_email'){ if(db.releaseFails) return {data:null,error:{message:'x'}}; if(db.sent_at!==null){db.sent_at=null;return {data:true,error:null}} return {data:false,error:null}}
      return {data:null,error:{message:'unknown'}}},
    functions:{invoke:async()=>{db.attempts++; await new Promise(r=>setTimeout(r,20)); if(db.failNext>0){db.failNext--;return {error:{message:'provider down'}}} db.accepts++;return {error:null}}},
  };
};
await import('/tmp/v13w/hs/h.ts');
const h=globalThis.__handler;
const call=async()=>{const r=await h(new Request('http://x/',{method:'POST',headers:{Authorization:'Bearer t'},body:'{"name":"A"}'}));return {s:r.status,b:await r.json()}};
let pass=0,fail=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
// S1 provider fails once after claim, then recovers
db.failNext=1; let r=await call();
ok('S1 provider failure returns 502',r.s===502); ok('S1 claim released after failure',db.sent_at===null&&db.rpc.includes('release_welcome_email'));
r=await call(); ok('S1 retry delivers (200 sent:true)',r.s===200&&r.b.sent===true); ok('S1 exactly one accepted delivery',db.accepts===1);
r=await call(); ok('S1 third call is already claimed, no extra provider call',r.s===200&&r.b.sent===false&&db.accepts===1&&db.attempts===2);
// S2 two concurrent calls, provider healthy
Object.assign(db,{sent_at:null,accepts:0,attempts:0,rpc:[],failNext:0});
const [a,b]=await Promise.all([call(),call()]);
ok('S2 concurrent: exactly one provider accept',db.accepts===1&&db.attempts===1); ok('S2 concurrent: one sent:true one already claimed',[a.b.sent,b.b.sent].sort().join()==='false,true');
// S3 provider fails AND release fails: never a duplicate
Object.assign(db,{sent_at:null,accepts:0,attempts:0,rpc:[],failNext:1,releaseFails:true});
r=await call(); ok('S3 502 and claim stays (no duplicate possible)',r.s===502&&db.sent_at===1);
db.releaseFails=false; r=await call(); ok('S3 later call does not send (already claimed)',r.b.sent===false&&db.accepts===0);
// S4 old v12 handler: provider failure strands the claim (the Max finding)
console.log('SUMMARY pass='+pass+' fail='+fail);
