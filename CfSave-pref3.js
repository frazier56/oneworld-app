/* pref3 (Max's PREF2 hold, 24 Dec 2026). Comfort save, third pass:
   - The version is read at the moment of sending, so the passenger's choice is written on top of what is saved right then.
   - Only fields the passenger touched change the saved setting. An untouched field keeps the saved value, on the ride too when the form had not loaded it.
   - A conflict is never re-based: the ride keeps its values, the saved setting is left as it is, and the passenger is told. Nothing is overwritten silently.
   - Every attempt reuses one operation id; the server remembers applied operations, so a replay is harmless even after other saves.
   - Refusals and conflicts are terminal and shown, on the normal path and on the later flush. Pending is per ride and per member. */
const KEY="ow:cf-pend",RETRY=/^(08|40|53|57|58|XX)/,wait=ms=>new Promise(z=>setTimeout(z,ms));let SEQ=0,CHAIN=Promise.resolve();
export const owCfOp=()=>{try{return crypto.randomUUID()}catch{return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)})}};
const kind=x=>{if(x&&!x.error)return"ok";const c=String(x&&x.error&&x.error.code||"");if(c===""||c==="timeout")return"retry";if(/^[0-9A-Z]{5}$/.test(c))return RETRY.test(c)?"retry":"refused";if(/^PGRST/.test(c))return/^PGRST00/.test(c)?"retry":"refused";return"retry"},
lv=v=>{const n=Number(v);return v!=null&&Number.isInteger(n)&&n>=1&&n<=10?n:null};
async function call(sb,name,args){try{const x=await Promise.race([Promise.resolve(args?sb.rpc(name,args):sb.rpc(name)),new Promise(z=>setTimeout(()=>z({error:{code:"timeout"}}),8e3))]);return{k:kind(x),d:x&&x.data!=null?(Array.isArray(x.data)?x.data[0]:x.data):null}}catch{return{k:"retry",d:null}}}
const load=()=>{try{const m=JSON.parse(localStorage.getItem(KEY)||"{}"),o={};if(m&&typeof m==="object"&&!Array.isArray(m))for(const k of Object.keys(m)){const v=m[k];v&&typeof v==="object"&&typeof v.id==="string"&&"tt"in v&&Date.now()-v.at<864e5&&(o[k]=v)}return o}catch{return{}}},
store=m=>{try{Object.keys(m).length?localStorage.setItem(KEY,JSON.stringify(m)):localStorage.removeItem(KEY)}catch{}},
put=o=>{const m=load();m[o.id]=o;const n={};Object.keys(m).sort((a,b)=>m[b].at-m[a].at).slice(0,5).forEach(k=>{n[k]=m[k]});store(n)},
clr=id=>{const m=load();delete m[id];store(m)};
function say(lang,what){try{const es=lang==="es"||lang==="co",el=document.createElement("div");el.setAttribute("role","status");el.setAttribute("data-ow","cf-save-"+what);el.textContent=what==="conflict"?(es?"Guardado para este viaje. Sus ajustes guardados ya habían cambiado y se dejaron como estaban.":"Saved for this ride. Your saved settings had already changed, so they were left as they are."):(es?"Sus preferencias no se guardaron en este viaje.":"Your ride preferences were not saved on this ride.");el.style.cssText="position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:400;width:max-content;max-width:min(92vw,420px);padding:12px 16px;border-radius:14px;background:#0b0f1a;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);text-align:center";document.body.appendChild(el);setTimeout(()=>{try{el.remove()}catch{}},7e3)}catch{}}
/* read the saved setting now, fix the version this choice is written on, and settle the two values the ride gets */
async function prepare(sb,o,fresh){if(o.op)return"ok";let base=null,sT=null,sK=null;
  if(fresh){const r=await call(sb,"ride_prefs_get");if(r.k!=="ok")return r.k;const d=r.d||{};base=Number(d.comfort_ver)||0;sT=lv(d.comfort_temp_level);sK=lv(d.comfort_talk_level)}
  else if(o.pv!=null)base=Number(o.pv)||0;
  o.rt=o.tt||o.tl!=null?o.tl:sT;o.rk=o.tk||o.kl!=null?o.kl:sK;
  if(!o.tt&&!o.tk&&o.rt==null&&o.rk==null)return"none";
  o.blind=base==null;o.base=base==null?0:base;o.op=owCfOp();put(o);return"ok"}
const write=(sb,o)=>call(sb,"ride_request_set_comfort_v3",{p_request:o.id,p_temp_level:o.rt,p_talk_level:o.rk,p_set_temp:!o.blind&&!!o.tt,p_set_talk:!o.blind&&!!o.tk,p_base_ver:o.base,p_op:o.op});
export async function owCfSave(sb,rec,lang){const q=++SEQ,o={...rec,at:rec.at||Date.now()};put(o);const turn=CHAIN;let free;CHAIN=new Promise(z=>{free=z});try{await turn}catch{}let first=!0;
  try{for(const d of[0,1500,4e3,9e3]){d&&await wait(d);
    if(!o.op){const p=await prepare(sb,o,!0);if(p==="none"){clr(o.id);return"none"}if(p==="refused"){clr(o.id);say(lang,"refused");return"refused"}if(p!=="ok"){first&&(first=!1,free());continue}}
    const r=await write(sb,o);first&&(first=!1,free());
    if(r.k==="ok"){clr(o.id);if(r.d&&r.d.default==="conflict"){if(q!==SEQ)return"superseded";say(lang,"conflict");return"conflict"}return"ok"}
    if(r.k==="refused"){clr(o.id);say(lang,"refused");return"refused"}}
  return"pending"}finally{first&&free()}}
/* a save left pending on an earlier visit: one try each, on the version it was made against; never re-based */
export async function owCfFlush(sb,uid,lang){const m=load(),mine=Object.keys(m).map(k=>m[k]).filter(o=>!o.u||!uid||o.u===uid).sort((a,b)=>a.at-b.at);if(!mine.length)return Object.keys(m).length?"other":"none";let out="ok";const rank={ok:0,refused:1,conflict:2,retry:3},up=x=>{rank[x]>rank[out]&&(out=x)};
  for(const o of mine){const p=await prepare(sb,o,!1);if(p==="none"){clr(o.id);continue}const r=await write(sb,o);
    if(r.k==="ok"){clr(o.id);if(o.blind||(r.d&&r.d.default==="conflict")){if(o.blind&&!o.tt&&!o.tk)continue;say(lang,"conflict");up("conflict")}}
    else if(r.k==="refused"){clr(o.id);say(lang,"refused");up("refused")}else up("retry")}
  return out}
