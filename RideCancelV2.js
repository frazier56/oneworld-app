/* NAV2: client for ride_cancel_preview_v2 / ride_cancel_confirm_v2 and ARRIVE1 RPCs. OFF by default.
   Flag: localStorage "ow_cancel_v2"==="1" or window.OW_CANCEL_V2===true. Nothing here logs coordinates or notes. */
export const OWCV2_DEFAULTS = Object.freeze({graceS:60,noShowWaitS:600,flatMinor:5000,perMinMinor:5000,capPct:100,platformSharePct:20,penaltyBase:1,penaltyProgress:4,futureSkewS:3,freeWindowMin:1});
const K="ow_cv2_op_v1_";
export function owCv2On(){try{if(typeof window!=="undefined"&&window.OW_CANCEL_V2===true)return true;return localStorage.getItem("ow_cancel_v2")==="1"}catch{return false}}
function uuid(){try{return crypto.randomUUID()}catch{return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)})}}
function ld(id){try{return JSON.parse(localStorage.getItem(K+id)||"null")}catch{return null}}
function sv(id,o){try{localStorage.setItem(K+id,JSON.stringify(o));return true}catch{return false}}
function clr(id){try{localStorage.removeItem(K+id)}catch{}}
/* scoped op id: one per (ride, reason, note, quote_ver). Written BEFORE send; reused on retry/reload; dropped on a definitive answer. */
export function owCv2Op(id,reason,note,qv){const s=[reason,note||"",qv].join("|"),c=ld(id);if(c&&c.s===s&&c.op)return c.op;const op=uuid();sv(id,{s,op,t:Date.now()});return op}
const memo=new Map;/* ride -> last quote seen by preview */
export const owCv2Hint=e=>!!e&&(e.hint==="use_cancel_v2"||/use_cancel_v2/.test(String(e.hint||e.message||"")));
const major=(m,d)=>Number(m||0)/Math.pow(10,d||0);
export function owCv2Shape(q){const d=q.decimals||0,fare=major(q.fare_minor,d),fee=major(q.fee_total_minor,d);
 return{...q,v2:true,blocked:q.blocked??null,opens_at:q.opens_at??null,fee_amount:fee,paid_amount:major(q.paid_minor,d),refund_amount:major(q.refund_minor,d),fee_pct:fare>0?Math.round(fee/fare*1000)/10:0,quote_ver:q.quote_ver}}
/* returns null when this ride must use the legacy path */
export async function owCv2Preview(sb,id,reason){if(!owCv2On())return null;
 const{data,error}=await sb.rpc("ride_cancel_preview_v2",{p_request:id,p_reason:reason});if(error)throw error;
 if(!data||data.state==="legacy_ride"){memo.delete(id);return null}
 if(data.state==="ok"){memo.set(id,{reason,qv:data.quote_ver});return owCv2Shape(data)}
 memo.delete(id);if(data.state==="blocked")return{...data,blocked:data.blocked||"unknown_reason",fee_amount:0,paid_amount:0,refund_amount:0,fee_pct:0};
 return{...data,blocked:"unavailable",fee_amount:0,paid_amount:0,refund_amount:0,fee_pct:0}}
/* returns {done:true} | null (legacy) ; throws typed errors: quote_changed, blocked, use_cancel_v2 */
export async function owCv2Confirm(sb,id,reason,note,text){if(!owCv2On())return null;const m=memo.get(id);if(!m||m.reason!==reason)return null;
 const op=owCv2Op(id,reason,note,m.qv);
 const{data,error}=await sb.rpc("ride_cancel_confirm_v2",{p_request:id,p_op:op,p_reason:reason,p_note:note||null,p_quote_ver:m.qv,p_text:text});
 if(error){throw error}/* op stays stored: a retry after a lost reply reuses it */
 if(!data){throw Object.assign(new Error("empty"),{code:"empty"})}
 if(data.state==="legacy_ride"){clr(id);memo.delete(id);return null}
 if(data.state==="cancelled"||data.state==="already_cancelled"){clr(id);memo.delete(id);return{done:true,state:data.state,result:data}}
 clr(id);memo.delete(id);
 if(data.state==="quote_changed")throw Object.assign(new Error("quote_changed"),{code:"quote_changed",quote:data.quote});
 throw Object.assign(new Error(data.blocked||data.state||"blocked"),{code:"blocked",state:data.state,blocked:data.blocked})}
/* ARRIVE1: driver reports a fix; seq is durable and strictly increasing per ride */
const A="ow_arr_seq_v1_";
export function owArrNextSeq(id){let n=0;try{n=+localStorage.getItem(A+id)||0}catch{}n=Math.max(n+1,Date.now());try{localStorage.setItem(A+id,String(n))}catch{}return n}
export async function owArrReport(sb,id,rev,pos){if(!owCv2On()||!pos||!pos.coords)return null;
 const c=pos.coords,seq=owArrNextSeq(id);
 const{data,error}=await sb.rpc("ride_arrival_report",{p_request:id,p_dest_rev:rev,p_lat:c.latitude,p_lng:c.longitude,p_accuracy_m:c.accuracy,p_observed_at:new Date(pos.timestamp||Date.now()).toISOString(),p_seq:seq});
 if(error)throw error;return data}
export async function owArrStatus(sb,id){const{data,error}=await sb.rpc("ride_arrival_status",{p_request:id});if(error)throw error;return data}
