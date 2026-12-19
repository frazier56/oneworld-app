/* NAV3: client for ride_cancel_preview_v2 / ride_cancel_confirm_v2 and ARRIVE1 RPCs. OFF by default.
   Flag: localStorage "ow_cancel_v2"==="1" or window.OW_CANCEL_V2===true. Nothing here logs coordinates or notes.
   NAV3 contract: the confirm intent {op,reason,note,text,qv} is written AND read back from storage BEFORE any RPC.
   Storage throws / silently drops => typed storage_unavailable, zero RPCs. After an ambiguous result the original
   op is retained; a different payload first resolves the original read-only and never sends a second op unprompted. */
export const OWCV2_DEFAULTS = Object.freeze({graceS:60,noShowWaitS:600,flatMinor:5000,perMinMinor:5000,capPct:100,platformSharePct:20,penaltyBase:1,penaltyProgress:4,futureSkewS:3,freeWindowMin:1});
const K="ow_cv2_op_v2_";
export function owCv2On(){try{if(typeof window!=="undefined"&&window.OW_CANCEL_V2===true)return true;return localStorage.getItem("ow_cancel_v2")==="1"}catch{return false}}
function uuid(){try{return crypto.randomUUID()}catch{return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)})}}
const fail=(code,extra)=>Object.assign(new Error(code),{code},extra||{});
function rd(id){try{const r=JSON.parse(localStorage.getItem(K+id)||"null");return r&&typeof r.op==="string"&&r.op?r:null}catch{return null}}
function clr(id){try{localStorage.removeItem(K+id)}catch{}}
const same=(a,b)=>!!a&&!!b&&a.op===b.op&&a.reason===b.reason&&a.note===b.note&&a.text===b.text&&a.qv===b.qv;
/* write + read back; anything but an exact echo is storage_unavailable and nothing is left behind */
function persist(id,rec){let ok=false;try{localStorage.setItem(K+id,JSON.stringify(rec));ok=same(rd(id),rec)}catch{ok=false}
 if(!ok){clr(id);throw fail("storage_unavailable")}}
const norm=(reason,note,text,qv)=>({reason,note:note||"",text:text==null?"":text,qv});
/* kept for callers of the NAV2 name: returns the durable op for this exact payload or throws storage_unavailable / unresolved_original */
export function owCv2Op(id,reason,note,qv,text){const p=norm(reason,note,text,qv),c=rd(id);
 if(c){if(c.reason===p.reason&&c.note===p.note&&c.text===p.text&&c.qv===p.qv)return c.op;throw fail("unresolved_original",{original:{reason:c.reason,note:c.note,text:c.text}})}
 const rec={op:uuid(),...p,t:Date.now()};persist(id,rec);return rec.op}
export function owCv2Pending(id){if(!owCv2On())return null;const r=rd(id);return r?{op:r.op,reason:r.reason,note:r.note,t:r.t}:null}
const memo=new Map;/* ride -> last quote seen by preview */
const ack=new Set;/* rides where the person tapped again after an unresolved_original: retry the ORIGINAL once */
export function owCv2AckRetry(id){ack.add(id)}
export const owCv2Hint=e=>!!e&&(e.hint==="use_cancel_v2"||/use_cancel_v2/.test(String(e.hint||e.message||"")));
const major=(m,d)=>Number(m||0)/Math.pow(10,d||0);
export function owCv2Shape(q){const d=q.decimals||0,fare=major(q.fare_minor,d),fee=major(q.fee_total_minor,d);
 return{...q,v2:true,blocked:q.blocked??null,opens_at:q.opens_at??null,fee_amount:fee,paid_amount:major(q.paid_minor,d),refund_amount:major(q.refund_minor,d),fee_pct:fare>0?Math.round(fee/fare*1000)/10:0,quote_ver:q.quote_ver}}
/* returns null when this ride must use the legacy path */
export async function owCv2Preview(sb,id,reason){if(!owCv2On())return null;
 const{data,error}=await sb.rpc("ride_cancel_preview_v2",{p_request:id,p_reason:reason});if(error)throw error;
 if(!data||data.state==="legacy_ride"){memo.delete(id);clr(id);return null}
 if(data.state==="ok"){memo.set(id,{reason,qv:data.quote_ver});return owCv2Shape(data)}
 memo.delete(id);if(data.state==="blocked")return{...data,blocked:data.blocked||"unknown_reason",fee_amount:0,paid_amount:0,refund_amount:0,fee_pct:0};
 return{...data,blocked:"unavailable",fee_amount:0,paid_amount:0,refund_amount:0,fee_pct:0}}
/* READ-ONLY canonical check (there is no receipt-by-op RPC): 'cancelled' | 'open' | 'unknown'. Never writes. */
export async function owCv2Resolve(sb,id){
 if(!sb||typeof sb.from!=="function")return"unknown";
 const T=p=>Promise.race([Promise.resolve(p),new Promise(r=>setTimeout(()=>r({data:null,error:{code:"timeout"}}),8e3))]);
 try{const[a,b]=await Promise.all([T(sb.from("ride_cancellations").select("ride_id").eq("ride_id",id).maybeSingle()),T(sb.from("ride_requests").select("status").eq("id",id).maybeSingle())]);
  if(a&&a.data)return"cancelled";if(b&&b.data&&b.data.status==="cancelled")return"cancelled";
  if(a&&!a.error&&b&&!b.error)return"open";return"unknown"}catch{return"unknown"}}
const definitive=e=>{const c=String(e&&e.code||"");return/^(22|23|42|P0|55)/.test(c)};
const inflight=new Map;
async function send(sb,id,rec){
 let r;
 try{r=await sb.rpc("ride_cancel_confirm_v2",{p_request:id,p_op:rec.op,p_reason:rec.reason,p_note:rec.note||null,p_quote_ver:rec.qv,p_text:rec.text})}
 catch(e){throw Object.assign(e instanceof Error?e:new Error(String(e)),{ambiguous:true})}
 const{data,error}=r||{};
 if(error){if(definitive(error)){clr(id);throw error}throw Object.assign(error,{ambiguous:true})}/* op stays stored: a retry reuses it */
 if(!data)throw fail("empty",{ambiguous:true});
 if(data.state==="legacy_ride"){clr(id);memo.delete(id);return null}
 if(data.state==="cancelled"||data.state==="already_cancelled"){clr(id);memo.delete(id);return{done:true,state:data.state,result:data}}
 clr(id);memo.delete(id);
 if(data.state==="quote_changed")throw fail("quote_changed",{quote:data.quote});
 throw fail(data.blocked||data.state||"blocked",{code:"blocked",state:data.state,blocked:data.blocked})}
/* returns {done:true} | null (legacy / flag off / nothing to confirm) ; throws typed errors:
   storage_unavailable, unresolved_original, in_flight, quote_changed, blocked, + ambiguous transport errors (ambiguous:true) */
export async function owCv2Confirm(sb,id,reason,note,text){if(!owCv2On())return null;
 const m=memo.get(id),c=rd(id);
 if(!c&&(!m||m.reason!==reason))return null;
 const want=norm(reason,note,text,m?m.qv:c.qv),key=[want.reason,want.note,want.qv,want.text].join("\u0001");
 const cur=inflight.get(id);if(cur){if(cur.k===key)return cur.p;throw fail("in_flight")}
 const run=(async()=>{
  if(!c){const rec={op:uuid(),...want,t:Date.now()};persist(id,rec);return send(sb,id,rec)}
  const same_=c.reason===want.reason&&c.note===want.note&&c.text===want.text&&c.qv===want.qv;
  if(same_)return send(sb,id,c);
  if(ack.has(id)){ack.delete(id);return send(sb,id,c)}/* explicit second attempt: retry the original, idempotent on the server */
  const st=await owCv2Resolve(sb,id);
  if(st==="cancelled"){clr(id);memo.delete(id);return{done:true,state:"already_cancelled",result:{resolved:"canonical"}}}
  throw fail("unresolved_original",{canon:st,original:{reason:c.reason,note:c.note,text:c.text}})
 })();
 inflight.set(id,{k:key,p:run});
 try{return await run}finally{if(inflight.get(id)&&inflight.get(id).p===run)inflight.delete(id)}}
/* explicit "start over": only after a read-only check; drops the stored original ONLY when the ride is verifiably not cancelled */
export async function owCv2Abandon(sb,id){const c=rd(id);if(!c)return{abandoned:true};
 const st=await owCv2Resolve(sb,id);
 if(st==="cancelled"){clr(id);memo.delete(id);return{done:true,state:"already_cancelled"}}
 if(st==="unknown")throw fail("unresolved_original",{canon:"unknown"});
 clr(id);return{abandoned:true}}
/* ARRIVE1: driver reports a fix; seq is durable, read back and strictly increasing per ride. null => cannot persist => do not report */
const A="ow_arr_seq_v1_";
export function owArrNextSeq(id){let prev=0;try{prev=+localStorage.getItem(A+id)||0}catch{return null}
 const n=Math.max(prev+1,Date.now());try{localStorage.setItem(A+id,String(n));if(localStorage.getItem(A+id)!==String(n))return null}catch{return null}return n}
export async function owArrReport(sb,id,rev,pos){if(!owCv2On()||!pos||!pos.coords)return null;
 const c=pos.coords,seq=owArrNextSeq(id);if(seq==null)return{ok:false,reason:"storage_unavailable"};
 const{data,error}=await sb.rpc("ride_arrival_report",{p_request:id,p_dest_rev:rev,p_lat:c.latitude,p_lng:c.longitude,p_accuracy_m:c.accuracy,p_observed_at:new Date(pos.timestamp||Date.now()).toISOString(),p_seq:seq});
 if(error)throw error;return data}
export async function owArrStatus(sb,id){const{data,error}=await sb.rpc("ride_arrival_status",{p_request:id});if(error)throw error;return data}
