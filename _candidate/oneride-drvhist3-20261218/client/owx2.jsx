// DRVHIST3 driver "Driving history" section. Spliced into the OneRide vehicle chunk (see apply_drvhist3.py).
// Free names in the chunk: l (React), a (jsx runtime), OWSB (Supabase client). No other dependency.
const OWE=m=>{const r=new Error(m);r.ow=1;return r};
const OWPL=[["uber","Uber"],["didi","DiDi"],["rappi","Rappi"],["indrive","inDrive"]];
const OWDH_WHY={not_platform:["That screen isn't from this app. Send the right two screens.","Esa pantalla no es de esta app. Envíe las dos pantallas correctas."],same_screen:["Both pictures are the same screen. Send one account screen and one rating screen.","Las dos fotos son la misma pantalla. Envíe una de su cuenta y una de su calificación."],public_page:["The account screen must be your private account page, not a public page.","La pantalla de cuenta debe ser su página privada, no una pública."],upload_missing:["A picture didn't finish uploading. Try again.","Una foto no terminó de subir. Intente de nuevo."],image_too_large:["A picture is too big. Try again.","Una foto es muy grande. Intente de nuevo."],timeout:["The last check didn't finish. Try again.","La última revisión no terminó. Intente de nuevo."],admin_rejected:["Our team couldn't confirm these screens. Send clearer ones.","Nuestro equipo no pudo confirmar estas pantallas. Envíe unas más claras."],not_driver:["Add your car first.","Primero agregue su carro."]};
function owDhImg(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image;im.onload=()=>{try{const s=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);c.toBlob(b=>{URL.revokeObjectURL(u);b?ok(b):no(new Error("img"))},"image/jpeg",.85)}catch(x){URL.revokeObjectURL(u);no(x)}};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error("img"))};im.src=u})}
const owDhNum=(x,d)=>x==null?"":Number(x).toLocaleString(d,{maximumFractionDigits:2});
const owDhHash=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(h2>>>0).toString(36).padStart(7,"0")+(h1>>>0).toString(36).padStart(7,"0")};
const owDhFs=f=>f?[f.name,f.size,f.lastModified,f.type].join("|"):"";
const owDhOpen=s=>s==="checking"||s==="pending_review";
function OWX2({lang:e,uid:o}){
  const es=e==="es"||e==="co"||/^es/i.test(String(e)),T=(en,sp)=>es?sp:en,loc=es?"es-CO":"en-US";
  const[ds,setDs]=l.useState(""),[og,setOg]=l.useState(null),[px,setPx]=l.useState({}),[ls,setLs]=l.useState("loading"),[busy,setBusy]=l.useState(!1),[msg,setMsg]=l.useState(null),[tick,setTick]=l.useState(0),[open,setOpen]=l.useState(null),[fl,setFl]=l.useState({}),[sub,setSub]=l.useState({});
  const inf=l.useRef(!1),sinf=l.useRef({}),dsT=l.useRef(!1),seq=l.useRef(0),alive=l.useRef(!1),uidR=l.useRef(o),pref=l.useRef({});
  // Load. Every read gets a number; a response that is not the newest, or arrives after the account/route changed, is dropped.
  async function load(){
    const my=++seq.current;
    try{
      const r=await OWSB.from("ride_vehicles").select("driving_since").eq("owner_id",o).maybeSingle();
      const v=await OWSB.from("ride_driver_platforms").select("platform,rating,trips,member_since,status,verified_at").eq("driver_id",o).eq("status","verified");
      const q=await OWSB.from("ride_platform_proofs").select("platform,status,reason_code,created_at,updated_at,submission_key").eq("driver_id",o).order("created_at",{ascending:!1}).limit(40);
      if(r.error||v.error||q.error||!r.data||!Array.isArray(v.data)||!Array.isArray(q.data))throw new Error("read");
      if(my!==seq.current||!alive.current||uidR.current!==o)return;
      const d0=r.data.driving_since?String(r.data.driving_since).slice(0,10):"",m={};
      v.data.forEach(x=>{m[x.platform]={v:x,all:[]}});
      q.data.forEach(x=>{const c=m[x.platform]||(m[x.platform]={all:[]});c.all.push(x);if(!c.p)c.p=x});
      if(!dsT.current)setDs(d0);
      setOg(g=>g&&dsT.current?g:{since:d0});pref.current=m;setPx(m);setLs("ready")
    }catch{if(my===seq.current&&alive.current)setLs(s=>s==="ready"?s:"error")}
  }
  l.useEffect(()=>{uidR.current=o;dsT.current=!1;setPx({});setFl({});setSub({});setOpen(null);setOg(null);setMsg(null);setLs("loading")},[o]);
  l.useEffect(()=>{alive.current=!0;load();return()=>{alive.current=!1;seq.current++}},[o,tick]);
  // Updates by themselves: poll while any proof is open, and refresh whenever the screen comes back into view.
  const waiting=OWPL.some(([k])=>{const p=(px[k]||{}).p;return p&&owDhOpen(p.status)});
  l.useEffect(()=>{
    const go=()=>{if(document.visibilityState==="visible"&&alive.current)load()};
    const id=waiting?setInterval(go,8000):0;
    document.addEventListener("visibilitychange",go);window.addEventListener("focus",go);
    return()=>{id&&clearInterval(id);document.removeEventListener("visibilitychange",go);window.removeEventListener("focus",go)}
  },[o,waiting]);
  async function saveSince(){if(ls!=="ready"||!og||busy||inf.current||ds===og.since)return;inf.current=!0;setBusy(!0);setMsg(null);try{const today=new Date().toISOString().slice(0,10);if(ds&&(ds>today||ds<"1950-01-01"))throw OWE(T("Check the date you started driving.","Revise la fecha en que empezó a manejar."));const sent=ds;const rs=await OWSB.rpc("ride_driver_extras_save",{p_set_since:!0,p_since:sent||null,p_upsert:[],p_remove:[]});if(rs.error)throw rs.error;setOg({since:sent});setMsg({ok:!0,t:ds!==sent?T("Saved. You changed it while saving. Save again to keep it.","Guardado. Lo cambió mientras guardaba. Guarde de nuevo para conservarlo."):T("Saved","Guardado")})}catch(x){setMsg({ok:!1,t:x&&x.ow?x.message:T("We couldn't save this. Nothing was changed. Try again in a moment.","No pudimos guardar. No se cambió nada. Intente de nuevo en un momento.")})}inf.current=!1;setBusy(!1)}
  const setErr=(k,t)=>setSub(s=>({...s,[k]:{err:t}}));
  const done=k=>{setSub(s=>{const n={...s};delete n[k];return n});setFl(s=>{const n={...s};delete n[k];return n});setOpen(null);setTick(x=>x+1)};
  // The durable submission key is derived from the two chosen files, so a retry (or a reload and the same files) reuses it.
  // An existing still-open check for the same files is resumed; a finished one gets a fresh number.
  function keyFor(k,fa,fr){const pre="d"+owDhHash(owDhFs(fa)+"#"+owDhFs(fr)+"#"+k),all=((px[k]||{}).all||[]).filter(x=>String(x.submission_key||"").indexOf(pre+"-")===0),openOne=all.find(x=>x.status==="checking");return openOne?openOne.submission_key:pre+"-"+all.length}
  // Ask the server to finish the unit of work for this key. Nothing is shown as verified until the saved proof says so.
  async function finishCall(k,key){
    let res;try{res=await OWSB.functions.invoke("ride-platform-verify",{body:{platform:k,submission_key:key,account_path:o+"/"+k+"/"+key+"-a.jpg",rating_path:o+"/"+k+"/"+key+"-r.jpg"}})}catch(x){res={error:x}}
    if(!res.error&&res.data&&res.data.status){done(k);return}
    let st=0,bd=null;try{st=res.error&&res.error.context&&res.error.context.status;bd=res.error&&res.error.context&&await res.error.context.json()}catch{}
    const er=bd&&bd.error;
    if(st===429||er==="too_many_attempts")setErr(k,T("You've tried five times today. Try again tomorrow.","Ya lo intentó cinco veces hoy. Intente de nuevo mañana."));
    else if(st===409||er==="already_open"){setErr(k,T("We're already checking your screens.","Ya estamos revisando sus pantallas."));setTick(x=>x+1)}
    else if(st===403||er==="not_driver")setErr(k,T("Add your car first.","Primero agregue su carro."));
    else{await load();const c=(pref.current[k]||{}).all||[];if(c.some(x=>x.submission_key===key))done(k);else setErr(k,T("We couldn't confirm it went through. Your pictures are saved. Press Send again to finish.","No pudimos confirmar que se envió. Sus fotos están guardadas. Oprima Enviar de nuevo para terminar."))}
  }
  async function send(k){
    const f=fl[k]||{};if(!f.a||!f.r||sinf.current[k])return;sinf.current[k]=!0;setSub(s=>({...s,[k]:{busy:!0}}));
    const key=keyFor(k,f.a,f.r),pa=o+"/"+k+"/"+key+"-a.jpg",pr=o+"/"+k+"/"+key+"-r.jpg";let stage=0;
    try{
      const A=await owDhImg(f.a),R=await owDhImg(f.r);
      for(const[p,b]of[[pa,A],[pr,R]]){
        const up=await OWSB.storage.from("ride-platform-proofs").upload(p,b,{contentType:"image/jpeg",upsert:!1});
        // The same key and path already stored (a retry after a lost reply) is the saved picture, not a failure.
        if(up.error&&!/duplicate|already exists|exists/i.test(String(up.error.message||"")+String(up.error.statusCode||"")+String(up.error.error||"")))throw new Error("up");
        stage++
      }
    }catch{
      setErr(k,stage>=1?T("The first picture is saved, but the second didn't upload. Nothing was submitted yet. Press Send to finish.","La primera foto está guardada, pero la segunda no subió. Aún no se envió nada. Oprima Enviar para terminar."):T("We couldn't upload the pictures. Nothing was submitted. Try again.","No pudimos subir las fotos. No se envió nada. Intente de nuevo."));
      sinf.current[k]=!1;return
    }
    await finishCall(k,key);sinf.current[k]=!1;setSub(s=>s[k]&&s[k].busy?(()=>{const n={...s};delete n[k];return n})():s)
  }
  async function resume(k,key){if(sinf.current[k])return;sinf.current[k]=!0;setSub(s=>({...s,[k]:{busy:!0}}));await finishCall(k,key);sinf.current[k]=!1;setSub(s=>s[k]&&s[k].busy?(()=>{const n={...s};delete n[k];return n})():s)}
  const hd=a.jsx("h2",{className:"text-[15px] font-extrabold",children:T("Driving history","Historial de manejo")});
  if(ls==="loading")return null;
  if(ls==="error")return a.jsxs("section",{className:"card mt-3 !p-4","data-ow":"ride-driver-extras",role:"alert",children:[hd,a.jsx("p",{className:"mt-1 text-[13px] leading-snug",children:T("We couldn't load these details, so nothing can be saved yet.","No pudimos cargar estos datos, así que aún no se puede guardar.")}),a.jsx("button",{type:"button","data-ow":"driver-extras-retry",onClick:()=>setTick(x=>x+1),className:"btn-secondary mt-3 min-h-[44px] w-full",children:T("Try again","Intentar de nuevo")})]});
  return a.jsxs("section",{className:"card mt-3 !p-4","data-ow":"ride-driver-extras",children:[hd,
    a.jsx("p",{className:"mt-1 text-[13px] leading-snug opacity-70",children:T("Riders see ratings we verified from your screenshots. You can't type a rating.","Los pasajeros ven calificaciones que verificamos con sus capturas. No se puede escribir una calificación.")}),
    a.jsxs("label",{className:"mt-3 block text-[13px] font-bold",children:[T("Driving since","Maneja desde"),a.jsx("input",{type:"date","data-ow":"driving-since",value:ds,max:new Date().toISOString().slice(0,10),onChange:r=>{dsT.current=!0;setDs(r.target.value)},className:"input mt-1 w-full text-base"})]}),
    ds!==(og&&og.since)&&a.jsx("button",{type:"button",disabled:busy||ls!=="ready",onClick:()=>void saveSince(),"aria-busy":busy,"data-ow":"driver-extras-save",className:"btn-primary mt-3 min-h-[44px] w-full disabled:opacity-50",children:busy?T("Saving…","Guardando…"):T("Save date","Guardar fecha")}),
    msg&&a.jsx("p",{role:msg.ok?"status":"alert",className:"mt-3 text-sm font-bold "+(msg.ok?"":"text-rose-600 dark:text-rose-300"),children:msg.t}),
    a.jsx("h3",{className:"mt-4 text-[14px] font-extrabold",children:T("Ride apps","Apps de viajes")}),
    OWPL.map(([k,n])=>{
      const c=px[k]||{},v=c.v,p=c.p,wait=p&&owDhOpen(p.status),stale=p&&p.status==="checking"&&Date.now()-Date.parse(p.updated_at||p.created_at)>150000,
        rej=p&&p.status==="rejected"&&(!v||Date.parse(p.created_at)>Date.parse(v.verified_at||0)),sb=sub[k]||{},f=fl[k]||{},isOpen=open===k&&!wait;
      const why=rej&&p.reason_code&&OWDH_WHY[p.reason_code]?T(OWDH_WHY[p.reason_code][0],OWDH_WHY[p.reason_code][1]):rej?T("We couldn't confirm these screens. Try again with clearer ones.","No pudimos confirmar estas pantallas. Intente de nuevo con unas más claras."):null;
      return a.jsxs("div",{className:"mt-2 rounded-xl border p-3 ow-edge","data-ow":"platform-"+k,"data-state":v?"verified":wait?"pending":rej?"rejected":"none","data-recheck":v&&wait?"1":"0",children:[
        a.jsxs("div",{className:"flex min-h-[44px] items-center gap-3 text-[14px] font-bold",children:[a.jsx("span",{children:n}),a.jsx("span",{className:"ml-auto text-right text-[11.5px] font-semibold "+(v?"text-teal":"opacity-60"),children:v?T("Verified","Verificado"):wait?T("In review","En revisión"):""})]}),
        v&&a.jsx("p",{className:"text-[13px] leading-snug","data-ow":"platform-"+k+"-facts",children:[owDhNum(v.rating,loc)+" ★",v.trips!=null?owDhNum(v.trips,loc)+" "+T("trips","viajes"):null,v.member_since?T("since ","desde ")+String(v.member_since).slice(0,4):null].filter(Boolean).join(" · ")}),
        wait&&a.jsx("p",{className:"text-[13px] leading-snug opacity-80","data-ow":"platform-"+k+"-wait",children:p.status==="pending_review"?T("A person on our team is reviewing your screens. This updates here by itself.","Una persona de nuestro equipo está revisando sus pantallas. Esto se actualiza solo."):stale?T("This check didn't finish.","Esta revisión no terminó."):T("We're receiving your screens. This updates here by itself.","Estamos recibiendo sus pantallas. Esto se actualiza solo.")}),
        stale&&a.jsx("button",{type:"button","data-ow":"proof-resume-"+k,disabled:!!sb.busy,onClick:()=>void resume(k,p.submission_key),className:"btn-secondary mt-2 min-h-[44px] w-full",children:sb.busy?T("Checking…","Revisando…"):T("Try again","Intentar de nuevo")}),
        stale&&sb.err&&a.jsx("p",{role:"alert",className:"mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300",children:sb.err}),
        why&&a.jsx("p",{role:"alert","data-ow":"platform-"+k+"-why",className:"mt-1 text-[13px] leading-snug text-rose-600 dark:text-rose-300",children:why}),
        !wait&&!isOpen&&a.jsx("button",{type:"button","data-ow":"proof-open-"+k,onClick:()=>setOpen(k),className:"btn-secondary mt-2 min-h-[44px] w-full",children:v?T("Update my rating","Actualizar mi calificación"):T("Add my screenshots","Agregar mis capturas")}),
        isOpen&&a.jsxs("div",{className:"mt-2","data-ow":"proof-form-"+k,children:[a.jsx("p",{className:"text-[12.5px] leading-snug opacity-75",children:T("Send 2 screenshots from the "+n+" driver app.","Envíe 2 capturas de la app de conductor de "+n+".")}),
          [["a",T("1. Account screen (shows your name)","1. Pantalla de cuenta (muestra su nombre)")],["r",T("2. Rating screen (rating, trips, since when)","2. Pantalla de calificación (nota, viajes, desde cuándo)")]].map(([w,lb])=>a.jsxs("label",{className:"mt-2 block text-[13px] font-bold",children:[lb,a.jsx("input",{type:"file",accept:"image/jpeg,image/png,image/webp","data-ow":"proof-file-"+w+"-"+k,disabled:!!sb.busy,onChange:r=>{const g=r.target.files&&r.target.files[0];setFl(s=>({...s,[k]:{...(s[k]||{}),[w]:g||null}}));setSub(s=>{const x={...s};delete x[k];return x})},className:"mt-1 block w-full text-[13px]"}),f[w]&&a.jsx("span",{className:"mt-0.5 block truncate text-[12px] font-semibold opacity-70",children:f[w].name})]},w)),
          !stale&&sb.err&&a.jsx("p",{role:"alert","data-ow":"proof-err-"+k,className:"mt-2 text-[13px] font-bold text-rose-600 dark:text-rose-300",children:sb.err}),
          a.jsxs("div",{className:"mt-3 grid grid-cols-2 gap-2",children:[a.jsx("button",{type:"button",disabled:!!sb.busy,onClick:()=>{setOpen(null);setSub(s=>{const x={...s};delete x[k];return x})},className:"btn-secondary min-h-[44px]",children:T("Cancel","Cancelar")}),a.jsx("button",{type:"button","data-ow":"proof-send-"+k,disabled:!f.a||!f.r||!!sb.busy,"aria-busy":!!sb.busy,onClick:()=>void send(k),className:"btn-primary min-h-[44px] disabled:opacity-50",children:sb.busy?T("Sending…","Enviando…"):T("Send","Enviar")})]})]})
      ]},k)
    })
  ]})
}
