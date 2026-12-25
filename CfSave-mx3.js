/* mx3 (Max's PREF3 hold and his MX2 form-baseline case, 24 Dec 2026). Comfort save, fifth pass:
   - The saved setting is written on the version the passenger SAW on the form, never on a version read later.
   - If the saved setting changed since then, a touched field is merged onto the newer version only when nobody changed that same field: its
     saved value is still the one the form showed (bt, bk). When that cannot be shown, the choice goes out on the version the form saw and the
     server refuses it if the setting moved; the passenger is told and nothing is overwritten silently.
   - If the form never finished reading, or a field was edited before the saved value reached the form, that field is written only when
     nothing was ever saved; otherwise it is left and the passenger is told.
   - The ride takes the values on the form. Each ride write carries the ride version this phone last knew, so an older write that lands late
     is refused by the server and changes nothing. One operation id per save; the server answers a replay without writing. */
const KEY="ow:cf-pend",RVK="ow:cf-rv",RETRY=/^(08|40|53|57|58|XX)/,wait=ms=>new Promise(z=>setTimeout(z,ms));let SEQ=0,CHAIN=Promise.resolve(),LAST=null;
export const owCfOp=()=>{try{return crypto.randomUUID()}catch{return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)})}};
const kind=x=>{if(x&&!x.error)return"ok";const c=String(x&&x.error&&x.error.code||"");if(c===""||c==="timeout")return"retry";if(/^[0-9A-Z]{5}$/.test(c))return RETRY.test(c)?"retry":"refused";if(/^PGRST/.test(c))return/^PGRST00/.test(c)?"retry":"refused";return"retry"},
lv=v=>{const n=Number(v);return v!=null&&Number.isInteger(n)&&n>=1&&n<=10?n:null};
async function call(sb,name,args){try{const x=await Promise.race([Promise.resolve(args?sb.rpc(name,args):sb.rpc(name)),new Promise(z=>setTimeout(()=>z({error:{code:"timeout"}}),8e3))]);return{k:kind(x),d:x&&x.data!=null?(Array.isArray(x.data)?x.data[0]:x.data):null}}catch{return{k:"retry",d:null}}}
const load=()=>{try{const m=JSON.parse(localStorage.getItem(KEY)||"{}"),o={};if(m&&typeof m==="object"&&!Array.isArray(m))for(const k of Object.keys(m)){const v=m[k];v&&typeof v==="object"&&typeof v.id==="string"&&"tt"in v&&Date.now()-v.at<864e5&&(o[k]=v)}return o}catch{return{}}},
store=m=>{try{Object.keys(m).length?localStorage.setItem(KEY,JSON.stringify(m)):localStorage.removeItem(KEY)}catch{}},
put=o=>{const m=load();m[o.id]=o;const n={};Object.keys(m).sort((a,b)=>m[b].at-m[a].at).slice(0,5).forEach(k=>{n[k]=m[k]});store(n)},
clr=id=>{const m=load();delete m[id];store(m)},
rvAll=()=>{try{const m=JSON.parse(localStorage.getItem(RVK)||"{}");return m&&typeof m==="object"&&!Array.isArray(m)?m:{}}catch{return{}}},
rvGet=id=>{const x=rvAll()[id],v=Number(x&&x.v);return Number.isInteger(v)&&v>=0?v:0},
rvPut=(id,v)=>{try{const m=rvAll(),n={};m[id]={v:Number(v)||0,at:Date.now()};Object.keys(m).sort((a,b)=>m[b].at-m[a].at).slice(0,20).forEach(k=>{n[k]=m[k]});localStorage.setItem(RVK,JSON.stringify(n))}catch{}};
function say(lang,what,why){try{const es=lang==="es"||lang==="co",el=document.createElement("div");el.setAttribute("role","status");el.setAttribute("data-ow","cf-save-"+what);why&&el.setAttribute("data-why",why);el.textContent=what==="conflict"?(why==="unknown"?(es?"Guardado para este viaje. No pudimos revisar sus ajustes guardados y se dejaron como estaban.":"Saved for this ride. Your saved settings could not be checked, so they were left as they are."):(es?"Guardado para este viaje. Sus ajustes guardados ya habían cambiado y se dejaron como estaban.":"Saved for this ride. Your saved settings had already changed, so they were left as they are.")):(es?"Sus preferencias no se guardaron en este viaje.":"Your ride preferences were not saved on this ride.");el.style.cssText="position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:400;width:max-content;max-width:min(92vw,420px);padding:12px 16px;border-radius:14px;background:#0b0f1a;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);text-align:center";document.body.appendChild(el);setTimeout(()=>{try{el.remove()}catch{}},7e3)}catch{}}
/* Read what is saved right now, then decide field by field. The baseline is what the form showed (pv, bt, bk). A field the SAME form
   (rec.f) saved earlier (LAST, from an earlier save than q) counts as seen at the value it saved, because that form still shows that
   choice. A new form reads its own baseline. Nothing else the server returned counts as seen: a field somebody else changed stays unseen until the form reads it. */
async function prepare(sb,o,q){if(o.op)return"ok";
  const r=await call(sb,"ride_prefs_get");if(r.k!=="ok")return r.k;
  const d=r.d||{},cv=Number(d.comfort_ver)||0,cT=lv(d.comfort_temp_level),cK=lv(d.comfort_talk_level);
  const known=o.pv!=null,pv=known?Number(o.pv)||0:null;let sT=known?o.bt:void 0,sK=known?o.bk:void 0;
  if(q&&o.f&&LAST&&LAST.u===o.u&&LAST.f===o.f&&LAST.q<q){"t"in LAST&&(sT=LAST.t);"k"in LAST&&(sK=LAST.k)}
  /* a touched field may be written when nothing was ever saved, or when its saved value is still the one the form showed */
  const free=(seen,cur)=>cv===0||(seen!==void 0&&lv(seen)===cur);let fT=!!o.tt,fK=!!o.tk,cf="",base=cv;
  {const mT=fT&&free(sT,cT),mK=fK&&free(sK,cK),moved=known&&cv!==pv;
    if(!(fT&&!mT)&&!(fK&&!mK));                        /* every touched field is free: write on the current version */
    else if(moved&&!mT&&!mK)base=pv;                   /* the setting moved and nothing is shown unchanged: send on the version the form saw; the server refuses it */
    else{cf=moved?"changed":"unknown";fT=mT;fK=mK}}    /* mixed, or the form never showed the saved value (edited before it loaded): save only what is free, leave the rest, tell the passenger */
  o.rt=o.tt||o.tl!=null?o.tl:cT;o.rk=o.tk||o.kl!=null?o.kl:cK;
  if(!o.tt&&!o.tk&&o.rt==null&&o.rk==null)return"none";
  o.fT=fT;o.fK=fK;o.cf=cf;o.base=base;o.rb=rvGet(o.id);o.op=owCfOp();put(o);return"ok"}
const write=(sb,o)=>call(sb,"ride_request_set_comfort_v3",{p_request:o.id,p_temp_level:o.rt,p_talk_level:o.rk,p_set_temp:!!o.fT,p_set_talk:!!o.fK,p_base_ver:o.base,p_op:o.op,p_ride_base:o.rb});
/* the server answered: settle the record. A newer write for the same ride means this one is simply dropped. */
function done(o,d,lang,loud,q){clr(o.id);
  if(d&&d.ok===!1){loud&&say(lang,"refused");return"refused"}
  if(d&&d.ride_ver!=null)rvPut(o.id,d.ride_ver);
  if(d&&d.ride==="conflict")return"superseded";
  if(q&&d&&(d.default==="saved"||d.default==="same")&&(o.fT||o.fK)&&o.f){LAST={...(LAST&&LAST.u===o.u&&LAST.f===o.f?LAST:{}),u:o.u,f:o.f,q};o.fT&&(LAST.t=o.rt);o.fK&&(LAST.k=o.rk)}
  if(o.cf||(d&&d.default==="conflict")){loud&&say(lang,"conflict",o.cf==="unknown"?"unknown":"changed");return"conflict"}
  return"ok"}
export async function owCfSave(sb,rec,lang){const q=++SEQ,o={...rec,at:rec.at||Date.now()};put(o);const turn=CHAIN;let free;CHAIN=new Promise(z=>{free=z});try{await turn}catch{}let first=!0;
  try{for(const d of[0,1500,4e3,9e3]){d&&await wait(d);
    if(!o.op){const p=await prepare(sb,o,q);if(p==="none"){clr(o.id);return"none"}if(p==="refused"){clr(o.id);say(lang,"refused");return"refused"}if(p!=="ok"){first&&(first=!1,free());continue}}
    const r=await write(sb,o);first&&(first=!1,free());
    if(r.k==="ok"){const out=done(o,r.d,lang,q===SEQ,q);return out==="conflict"&&q!==SEQ?"superseded":out}
    if(r.k==="refused"){clr(o.id);say(lang,"refused");return"refused"}}
  return"pending"}finally{first&&free()}}
/* a save left pending on an earlier visit: one try each, under the same rules; an operation already prepared is replayed as it was */
export async function owCfFlush(sb,uid,lang){const m=load(),mine=Object.keys(m).map(k=>m[k]).filter(o=>!o.u||!uid||o.u===uid).sort((a,b)=>a.at-b.at);if(!mine.length)return Object.keys(m).length?"other":"none";let out="ok";const rank={ok:0,superseded:0,refused:1,conflict:2,retry:3},up=x=>{rank[x]>rank[out]&&(out=x)};
  for(const o of mine){const p=await prepare(sb,o,0);if(p==="none"){clr(o.id);continue}if(p==="refused"){clr(o.id);say(lang,"refused");up("refused");continue}if(p!=="ok"){up("retry");continue}
    const r=await write(sb,o);if(r.k==="ok")up(done(o,r.d,lang,!0,0));else if(r.k==="refused"){clr(o.id);say(lang,"refused");up("refused")}else up("retry")}
  return out}
