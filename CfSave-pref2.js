/* pref2 (Max, 24 Dec 2026): comfort save with a server version check. The ride always keeps the values shown on the form; the member's
   saved setting changes only for the fields he set, on top of the version he last read, once per operation. Retries reuse the operation,
   so they are harmless; an older save can keep retrying for its own ride but can never replace a newer choice. */
const KEY="ow:cf-pend",RETRY=/^(08|40|53|57|58|XX)/,wait=ms=>new Promise(z=>setTimeout(z,ms));let SEQ=0;
export const owCfOp=()=>{try{return crypto.randomUUID()}catch{return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)})}};
const kind=x=>{if(x&&!x.error)return"ok";const c=String(x&&x.error&&x.error.code||"");if(c===""||c==="timeout")return"retry";if(/^[0-9A-Z]{5}$/.test(c))return RETRY.test(c)?"retry":"refused";if(/^PGRST/.test(c))return/^PGRST00/.test(c)?"retry":"refused";return"retry"};
async function once(sb,o){try{const x=await Promise.race([Promise.resolve(sb.rpc("ride_request_set_comfort_v3",{p_request:o.id,p_temp_level:o.tl,p_talk_level:o.kl,p_set_temp:!!o.st,p_set_talk:!!o.sk,p_base_ver:o.base||0,p_op:o.op})),new Promise(z=>setTimeout(()=>z({error:{code:"timeout"}}),8e3))]);return{k:kind(x),d:x&&x.data||null}}catch{return{k:"retry",d:null}}}
const load=()=>{try{const m=JSON.parse(localStorage.getItem(KEY)||"{}"),o={};if(m&&typeof m==="object"&&!Array.isArray(m))for(const k of Object.keys(m)){const v=m[k];v&&typeof v==="object"&&typeof v.id==="string"&&typeof v.op==="string"&&Date.now()-v.at<864e5&&(o[k]=v)}return o}catch{return{}}},
store=m=>{try{Object.keys(m).length?localStorage.setItem(KEY,JSON.stringify(m)):localStorage.removeItem(KEY)}catch{}},
put=o=>{const m=load();m[o.id]=o;const n={};Object.keys(m).sort((a,b)=>m[b].at-m[a].at).slice(0,5).forEach(k=>{n[k]=m[k]});store(n)},
clr=id=>{const m=load();delete m[id];store(m)};
function say(lang){try{const es=lang==="es"||lang==="co",el=document.createElement("div");el.setAttribute("role","status");el.setAttribute("data-ow","cf-save-refused");el.textContent=es?"Sus preferencias no se guardaron en este viaje.":"Your ride preferences were not saved on this ride.";el.style.cssText="position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:400;max-width:min(92vw,420px);padding:12px 16px;border-radius:14px;background:#0b0f1a;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);text-align:center";document.body.appendChild(el);setTimeout(()=>{try{el.remove()}catch{}},6500)}catch{}}
export async function owCfSave(sb,rec,lang){const q=++SEQ;let o={...rec,at:rec.at||Date.now()};put(o);const dl=[0,1500,4e3,9e3];let i=0,rb=0,skip=!1;
  while(i<dl.length){!skip&&dl[i]&&await wait(dl[i]);skip=!1;const r=await once(sb,o);
    if(r.k==="ok"){const cf=!!(r.d&&r.d.default==="conflict");if(cf&&q===SEQ&&rb<2){rb++;o={...o,base:Number(r.d.ver)||0,op:owCfOp()};put(o);skip=!0;continue}clr(o.id);return cf?(q===SEQ?"conflict":"superseded"):"ok"}
    if(r.k==="refused"){clr(o.id);say(lang);return"refused"}
    i++}
  return"pending"}
export async function owCfFlush(sb,uid,lang){const m=load(),mine=Object.keys(m).map(k=>m[k]).filter(o=>!o.u||!uid||o.u===uid).sort((a,b)=>a.at-b.at);if(!mine.length)return Object.keys(m).length?"other":"none";let out="ok";
  for(const o of mine){const r=await once(sb,o);if(r.k==="ok"||r.k==="refused")clr(o.id);else out="retry"}
  return out}
