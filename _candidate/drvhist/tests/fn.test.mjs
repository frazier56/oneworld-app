import { build } from "esbuild"; import assert from "node:assert/strict"; import fs from "node:fs";
const UID="11111111-1111-4111-8111-111111111111";
// ---- bundle index.ts with the supabase import swapped for a mock
const mockSrc = `export function createClient(){ return globalThis.__DB.client(); }`;
fs.writeFileSync("mock-supabase.mjs", mockSrc);
await build({ entryPoints:["../fn/index.ts"], bundle:true, format:"esm", outfile:"fn.bundle.mjs", platform:"node",
  plugins:[{name:"alias",setup(b){ b.onResolve({filter:/^https:\/\/esm\.sh\//},()=>({path:process.cwd()+"/mock-supabase.mjs"})); }}], logLevel:"error" });
let n=0,f=0; const T=async(name,fn)=>{ try{ await fn(); n++; console.log("ok  "+name);}catch(e){ f++; console.log("FAIL "+name+"\n   "+(e.message||e).split("\n")[0]); } };

class DB {
  constructor(){ this.t={ride_vehicles:[{owner_id:UID}],profiles:[{id:UID,full_name:"Lee Frazier"}],ride_platform_proofs:[],ride_driver_platforms:[]}; this.files={}; this.fail={}; this.delay=0; this.calls={fetch:0}; }
  client(){ const db=this; return { auth:{ async getUser(tok){ if(db.fail.auth) return {error:{status:503}}; return tok==="good"?{data:{user:{id:UID}}}:{error:{status:401}}; } },
    storage:{ from(){ return { async download(p){ if(db.fail.download||!(p in db.files)) return {error:{message:"nf"}}; const buf=db.files[p]; return {data:{type:"image/jpeg",async arrayBuffer(){return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);}}}; } }; } },
    from(table){ return new Q(db,table); } }; }
}
class Q { constructor(db,t){this.db=db;this.t=t;this.f=[];this.op="select";this.opts={};}
  select(c,o){ if(this.op==="select"||this.op==="insert") {this.sel=true;} this.opts=o||{}; return this;}
  insert(r){this.op="insert";this.row=r;return this;} update(r){this.op="update";this.row=r;return this;} upsert(r,o){this.op="upsert";this.row=r;this.up=o;return this;}
  eq(k,v){this.f.push(r=>r[k]===v);return this;} gte(k,v){this.f.push(r=>r[k]>=v);return this;} lt(k,v){this.f.push(r=>r[k]<v);return this;}
  maybeSingle(){this.one=1;return this;} single(){this.one=2;return this;}
  then(ok,no){ return this.run().then(ok,no); }
  async run(){ const db=this.db, rows=db.t[this.t]; await new Promise(r=>setTimeout(r,db.delay));
    if(db.fail[this.t+"."+this.op]) return {error:{code:"XX000",message:"boom"}};
    const m=rows.filter(r=>this.f.every(g=>g(r)));
    if(this.op==="insert"){ if(this.t==="ride_platform_proofs"){ const o=this.row; if(rows.some(r=>r.driver_id===o.driver_id&&r.platform===o.platform&&["checking","pending_review"].includes(r.status))) return {error:{code:"23505"}}; }
      const row={id:"p"+(rows.length+1),created_at:new Date().toISOString(),...this.row}; rows.push(row); return this.one?{data:row}:{data:[row]}; }
    if(this.op==="update"){ m.forEach(r=>Object.assign(r,this.row)); return {data:m}; }
    if(this.op==="upsert"){ const k=this.up.onConflict.split(","); const ex=rows.find(r=>k.every(c=>r[c]===this.row[c])); if(ex) Object.assign(ex,this.row); else rows.push({...this.row}); return {data:null}; }
    if(this.opts.head) return {count:m.length}; return this.one?{data:m[0]??null}:{data:m};
  } }
let handler; globalThis.Deno={ env:{ _:{}, get(k){return this._[k];} }, serve:(h)=>{handler=h;} };
globalThis.__DB=null; await import("./fn.bundle.mjs?"+Date.now());
const jpg=Buffer.from("ffd8ffe000104a46494600010100000100010000ffd9","hex");
const files=(db,p="uber")=>{ db.files[`${UID}/${p}/a1.jpg`]=jpg; db.files[`${UID}/${p}/r1.jpg`]=jpg; };
const call=(body,tok="good")=>handler(new Request("http://x",{method:"POST",headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:JSON.stringify(body)}));
const ok={platform:"uber",account_path:`${UID}/uber/a1.jpg`,rating_path:`${UID}/uber/r1.jpg`};
const setAI=(v,fail)=>{ globalThis.fetch=async()=>{ db.calls.fetch++; if(fail) return new Response("x",{status:500}); return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(v)}}]}),{status:200}); }; };
const good={account:{platform_match:true,name_match:true,owner_only_view:true},stats:{platform_match:true,rating:4.93,trips:1204,member_since:"2021-03-01"},looks_edited:false,same_screen:false,confidence:0.95};
let db; const fresh=(env={})=>{ db=new DB(); globalThis.__DB=db; files(db); Deno.env._={...env}; };

await T("no token -> 401",async()=>{ fresh(); const r=await call(ok,""); assert.equal(r.status,401); });
await T("bad paths (other user's folder) -> 400",async()=>{ fresh(); const r=await call({...ok,account_path:`22222222-2222-4222-8222-222222222222/uber/a1.jpg`}); assert.equal(r.status,400); });
await T("same file twice -> 400",async()=>{ fresh(); const r=await call({...ok,rating_path:ok.account_path}); assert.equal(r.status,400); });
await T("path traversal -> 400",async()=>{ fresh(); const r=await call({...ok,account_path:`${UID}/uber/../x.jpg`}); assert.equal(r.status,400); });
await T("unknown platform -> 400",async()=>{ fresh(); const r=await call({...ok,platform:"lyft"}); assert.equal(r.status,400); });
await T("not a driver -> 403",async()=>{ fresh(); db.t.ride_vehicles=[]; const r=await call(ok); assert.equal(r.status,403); });
await T("NO AI KEY -> pending_review, NOT verified, nothing written to platform row",async()=>{ fresh(); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(r.reason,"ai_not_configured"); assert.equal(db.t.ride_driver_platforms.length,0); assert.equal(db.t.ride_platform_proofs[0].status,"pending_review"); });
await T("AI pass -> verified with extracted numbers, platform row written, driver-typed fields ignored",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI(good); const r=await (await call({...ok,rating:5,trips:99999})).json(); assert.equal(r.status,"verified"); assert.equal(r.rating,4.93); assert.equal(r.trips,1204); assert.equal(r.since,"2021-03-01"); const p=db.t.ride_driver_platforms[0]; assert.equal(p.rating,4.93); assert.equal(p.status,"verified"); assert.equal(db.t.ride_platform_proofs[0].status,"verified"); });
await T("AI says name mismatch -> pending_review (a person decides), no verified row",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI({...good,account:{...good.account,name_match:false}}); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(r.reason,"name_mismatch"); assert.equal(db.t.ride_driver_platforms.length,0); });
await T("AI says wrong app -> rejected not_platform",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI({...good,stats:{...good.stats,platform_match:false}}); const r=await (await call(ok)).json(); assert.equal(r.status,"rejected"); assert.equal(r.reason,"not_platform"); });
await T("low confidence -> pending_review",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI({...good,confidence:0.6}); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); });
await T("rating 9.9 out of range -> pending_review, no row",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI({...good,stats:{...good.stats,rating:9.9}}); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(db.t.ride_driver_platforms.length,0); });
await T("model errors (503s) -> pending_review check_unavailable, slot closed",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI(null,true); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(r.reason,"check_unavailable"); assert.ok(!db.t.ride_platform_proofs.some(x=>x.status==="checking")); });
await T("storage read fails -> rejected upload_missing (driver retries), never verified",async()=>{ fresh({GEMINI_API_KEY:"k"}); db.fail.download=1; const r=await (await call(ok)).json(); assert.equal(r.reason,"upload_missing"); assert.equal(db.t.ride_driver_platforms.length,0); });
await T("DOUBLE TAP: two simultaneous calls -> one runs, the other 409; exactly one proof row",async()=>{ fresh({GEMINI_API_KEY:"k"}); db.delay=15; setAI(good); const [a,b]=await Promise.all([call(ok),call(ok)]); const s=[a.status,b.status].sort(); assert.deepEqual(s,[200,409]); assert.equal(db.t.ride_platform_proofs.length,1); assert.equal(db.calls.fetch,1); });
await T("retry after a lost response while pending -> 409 already_open, no second model call",async()=>{ fresh(); await call(ok); const r=await call({...ok,account_path:`${UID}/uber/a2.jpg`,rating_path:`${UID}/uber/r2.jpg`}); assert.equal(r.status,409); });
await T("resubmit after rejected is allowed",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI({...good,same_screen:true}); const a=await (await call(ok)).json(); assert.equal(a.reason,"same_screen"); setAI(good); const b=await (await call(ok)).json(); assert.equal(b.status,"verified"); });
await T("daily cap: 6th attempt -> 429",async()=>{ fresh({GEMINI_API_KEY:"k"}); for(let i=0;i<5;i++){ setAI({...good,same_screen:true}); await call(ok); } const r=await call(ok); assert.equal(r.status,429); });
await T("stale 'checking' row (crashed run) is closed and does not block",async()=>{ fresh(); db.t.ride_platform_proofs.push({id:"old",driver_id:UID,platform:"uber",status:"checking",created_at:new Date(Date.now()-400000).toISOString()}); const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(db.t.ride_platform_proofs.find(x=>x.id==="old").status,"rejected"); });
await T("auth service down -> 503, not 401",async()=>{ fresh(); db.fail.auth=1; const r=await call(ok); assert.equal(r.status,503); });
await T("existing verified row survives a later pending/rejected submission",async()=>{ fresh({GEMINI_API_KEY:"k"}); db.t.ride_driver_platforms.push({driver_id:UID,platform:"uber",rating:4.9,trips:10,status:"verified"}); setAI({...good,stats:{...good.stats,platform_match:false}}); await call(ok); assert.equal(db.t.ride_driver_platforms[0].rating,4.9); });
await T("platform row write fails -> pending_review store_failed (never reports verified)",async()=>{ fresh({GEMINI_API_KEY:"k"}); setAI(good); db.fail["ride_driver_platforms.upsert"]=1; const r=await (await call(ok)).json(); assert.equal(r.status,"pending_review"); assert.equal(r.reason,"store_failed"); });
// ---- decide() table
const {decide}=await import("../fn/decide.ts");
const cases=[["null verdict",null,"pending_review"],["good",good,"verified"],["conf 0.84",{...good,confidence:0.84},"pending_review"],["conf 0.85",{...good,confidence:0.85},"verified"],["public page",{...good,account:{...good.account,owner_only_view:false}},"rejected"],["edited",{...good,looks_edited:true},"pending_review"],["trips -5 ignored",{...good,stats:{...good.stats,trips:-5}},"verified"],["future since dropped",{...good,stats:{...good.stats,member_since:"2999-01-01"}},"verified"],["string rating '4,87'",{...good,stats:{...good.stats,rating:"4,87"}},"verified"],["rating null",{...good,stats:{...good.stats,rating:null}},"pending_review"],["garbage object",{foo:1},"pending_review"]];
for(const [nm,v,exp] of cases) await T("decide: "+nm,async()=>assert.equal(decide(v).status,exp));
await T("decide: trips -5 -> null, future since -> null, comma rating -> 4.87",async()=>{ assert.equal(decide({...good,stats:{...good.stats,trips:-5}}).trips,null); assert.equal(decide({...good,stats:{...good.stats,member_since:"2999-01-01"}}).since,null); assert.equal(decide({...good,stats:{...good.stats,rating:"4,87"}}).rating,4.87); });
console.log(`\n${n} passed, ${f} failed`); process.exit(f?1:0);
