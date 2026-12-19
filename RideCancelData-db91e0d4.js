/* NAV4: flag-gated cancel preview/confirm adapter. Own content-addressed file so the released data module stays byte-identical.
   Same behavior as released z/H with the cancel v2 client in front; flag OFF => legacy RPCs only. */
import{s as o}from"./index-DpAwH6VP.js";
import{j as pay}from"./data-i6rylKAl.js";
import*as OWCV2 from"./RideCancelV2.js";
const _=e=>e==null?null:Number(e);
const h=e=>({...e??{},blocked:(e==null?void 0:e.blocked)??null,opens_at:(e==null?void 0:e.opens_at)??null,fee_pct:_(e==null?void 0:e.fee_pct)??0,fee_amount:_(e==null?void 0:e.fee_amount)??0,paid_amount:_(e==null?void 0:e.paid_amount)??0,refund_amount:_(e==null?void 0:e.refund_amount)??0});
export async function owCancelPreview(e,r){const owv=await OWCV2.owCv2Preview(o,e,r);if(owv)return h(owv);const{data:t,error:a}=await o.rpc("ride_cancel_preview",{p_request:e,p_reason:r});if(a)throw a;return h(t)}
export async function owCancelConfirm(e,r,t,a,n){const owc=await OWCV2.owCv2Confirm(o,e,r,t,a);if(owc){n==="card"&&pay("refund",e).catch(()=>{});return}if(OWCV2.owCv2Pending(e))throw Object.assign(new Error("unresolved_original"),{code:"unresolved_original"});const{error:s}=await o.rpc("ride_cancel_with_reason",{p_request:e,p_reason:r,p_note:t||null,p_text:a});if(s){if(OWCV2.owCv2Hint(s))throw Object.assign(new Error("use_cancel_v2"),{code:"use_cancel_v2"});throw s}n==="card"&&pay("refund",e).catch(()=>{})}
