import fs from"node:fs";
const store=()=>{const m=new Map;return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),_m:m}};
globalThis.localStorage=store();
const M=await import(process.argv[2]||"../app/RideCancelV2.js");
let pass=0,fail=0;const T=(n,c)=>{c?pass++:(fail++,console.log("FAIL",n))};
function server(o={}){const s={versioned:true,status:"booked",ver:"v1",ops:new Map,cancels:0,legacyCalls:0,dropReply:0,qver:"q1",...o};
 s.sb={async rpc(n,a){
  if(n==="ride_cancel_preview_v2"){if(!s.versioned)return{data:{state:"legacy_ride"},error:null};return{data:{state:"ok",quote_ver:s.qver,decimals:0,fare_minor:20000,fee_total_minor:5000,paid_minor:0,refund_minor:0},error:null}}
  if(n==="ride_cancel_confirm_v2"){if(!s.versioned)return{data:{state:"legacy_ride"},error:null};
   if(s.ops.has(a.p_op))return{data:s.ops.get(a.p_op),error:null};
   if(s.status==="cancelled")return{data:{state:"already_cancelled"},error:null};
   if(a.p_quote_ver!==s.qver)return{data:{state:"quote_changed",quote:{quote_ver:s.qver}},error:null};
   s.status="cancelled";s.cancels++;const r={state:"cancelled"};s.ops.set(a.p_op,r);
   if(s.dropReply>0){s.dropReply--;return{data:null,error:{message:"network",code:"net"}}}return{data:r,error:null}}
  if(n==="ride_cancel_with_reason"){s.legacyCalls++;if(s.versioned)return{data:null,error:{message:"this ride uses the new cancel rules",hint:"use_cancel_v2",code:"55000"}};if(s.status==="cancelled")return{data:null,error:{message:"only a booked ride"}};s.status="cancelled";s.cancels++;return{data:null,error:null}}
  return{data:null,error:{message:"unknown "+n}}}};return s}
const flag=v=>{localStorage.setItem("ow_cancel_v2",v?"1":"0")};
// legacy-style call used by NAV1 (no v2)
const legacy=async(s,id)=>{const{error}=await s.sb.rpc("ride_cancel_with_reason",{p_request:id});if(error)throw error};
// T0 flag OFF => v2 never touched
flag(0);{const s=server({versioned:false});T("off preview null",await M.owCv2Preview(s.sb,"r","x")===null);T("off confirm null",await M.owCv2Confirm(s.sb,"r","x","","t")===null)}
flag(1);
// 1 lost reply then retry: one cancellation, op reused
{const s=server({dropReply:1});await M.owCv2Preview(s.sb,"r1","changed_mind");let e=null;try{await M.owCv2Confirm(s.sb,"r1","changed_mind","","t")}catch(x){e=x}
 T("lost reply errors",!!e);const op1=localStorage.getItem("ow_cv2_op_v2_r1");T("op durable before/after",!!op1);
 await M.owCv2Preview(s.sb,"r1","changed_mind");const r=await M.owCv2Confirm(s.sb,"r1","changed_mind","","t");T("retry done",r&&r.done);T("one cancellation",s.cancels===1);T("op cleared",localStorage.getItem("ow_cv2_op_v2_r1")===null)}
// 2 double tap concurrent
{const s=server();await M.owCv2Preview(s.sb,"r2","changed_mind");const[a,b]=await Promise.all([M.owCv2Confirm(s.sb,"r2","changed_mind","","t"),M.owCv2Confirm(s.sb,"r2","changed_mind","","t")]);
 T("double tap both done",a&&b&&a.done&&b.done);T("double tap one cancel",s.cancels===1)}
// 3 reload: memory lost, op persisted; same op after reload
{const s=server({dropReply:1});await M.owCv2Preview(s.sb,"r3","changed_mind");try{await M.owCv2Confirm(s.sb,"r3","changed_mind","","t")}catch{}
 const op=JSON.parse(localStorage.getItem("ow_cv2_op_v2_r3")).op;const M2=await import(process.argv[2]+"?reload"+Math.random());
 await M2.owCv2Preview(s.sb,"r3","changed_mind");await M2.owCv2Confirm(s.sb,"r3","changed_mind","","t");T("reload reuses op",JSON.parse(JSON.stringify([...s.ops.keys()])).length===1&&s.ops.has(op)&&s.cancels===1)}
// 4 stale quote
{const s=server();await M.owCv2Preview(s.sb,"r4","changed_mind");s.qver="q2";let e=null;try{await M.owCv2Confirm(s.sb,"r4","changed_mind","","t")}catch(x){e=x}
 T("stale quote typed",e&&e.code==="quote_changed");T("stale no cancel",s.cancels===0);T("stale clears op",localStorage.getItem("ow_cv2_op_v2_r4")===null)}
// 5 mixed client: legacy-only client on versioned ride is refused with hint; v2 flag-off client path surfaces typed error
{const s=server();let e=null;try{await legacy(s,"r5")}catch(x){e=x}T("legacy refused on versioned",e&&M.owCv2Hint(e));T("legacy no cancel",s.cancels===0)}
// 6 unversioned ride with flag on: falls to legacy
{const s=server({versioned:false});T("unversioned preview null",await M.owCv2Preview(s.sb,"r6","x")===null);T("unversioned confirm null",await M.owCv2Confirm(s.sb,"r6","x","","t")===null)}
// 7 concurrent cancel by other party: already_cancelled treated as done
{const s=server();await M.owCv2Preview(s.sb,"r7","changed_mind");s.status="cancelled";const r=await M.owCv2Confirm(s.sb,"r7","changed_mind","","t");T("already cancelled done",r&&r.done&&r.state==="already_cancelled")}
// 8 reason change after preview must not reuse stale quote
{const s=server();await M.owCv2Preview(s.sb,"r8","changed_mind");T("reason mismatch -> null",await M.owCv2Confirm(s.sb,"r8","other","x","t")===null)}
// 9 distinct op per distinct (reason,note,quote)
{const a=M.owCv2Op("r9","a","","q1");let e=null;try{M.owCv2Op("r9","b","","q1")}catch(x){e=x}T("NAV3: op does NOT rotate silently (superseded NAV2 check 9)",!!a&&e&&e.code==="unresolved_original")}
// 10 seq strictly increasing
{const a=M.owArrNextSeq("z"),b=M.owArrNextSeq("z");T("seq increasing",b>a)}
console.log(`pass ${pass} fail ${fail}`);
