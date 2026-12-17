// DRVHIST2 admin queue: OneRide tab section "Driving history proofs". Free names in AdminScreen chunk: g (React), e (jsx), M (Supabase), owUse, owList, OwListState, OwPhotos, owAcErr.
const OWPR_WHY={human_review:["A person reads every one. Type what the screen shows.","Una persona lee cada una. Escriba lo que muestra la pantalla."],ai_not_configured:["No AI key set. A person has to read these.","No hay llave de IA. Una persona debe leerlas."],check_unavailable:["The AI check was unavailable.","La revisión de IA no estuvo disponible."],unclear:["The AI was not sure.","La IA no estuvo segura."],name_mismatch:["The name may not match.","Puede que el nombre no coincida."],edited:["The pictures may be edited.","Las fotos pueden estar editadas."],rating_unreadable:["The rating could not be read.","No se pudo leer la calificación."]};
const OWPR_REJ=[["admin_rejected","Could not confirm","No se pudo confirmar"],["not_platform","Not from this app","No es de esta app"],["same_screen","Same screen twice","La misma pantalla dos veces"],["public_page","Public page, not private","Página pública, no privada"]];
function OwProofs({isAdmin:t,nonce:s}){
  const T=owUse(),L=owList(()=>M.rpc("ride_platform_proofs_admin",{p_status:"pending_review"}),t,[s]),[bz,setBz]=g.useState(null),[ed,setEd]=g.useState({}),[rj,setRj]=g.useState({}),[msg,setMsg]=g.useState(null),[dec,setDec]=g.useState({}),[ph,setPh]=g.useState({}),bzr=g.useRef(!1),phr=g.useRef({}),[stl,setStl]=g.useState({}),stlr=g.useRef({});phr.current=ph;
  const setS=o=>{stlr.current=o;setStl(o)};
  const ckOf=r=>r.id+":"+r.version,okPh=(r,p)=>!!p&&p.ck===ckOf(r)&&p.total===2&&!p.wait&&p.failed===0&&p.loaded===2;
  g.useEffect(()=>{if(L.d)setDec({})},[L.d]);
  // COMBO (MAX DRVHIST3 block c): a stale_request (40001) leaves the proof UNRESOLVED until a later SUCCESSFUL read shows a newer version
  // (or the proof is gone) AND both pictures of that newest version have decoded. A failed read keeps it unresolved; drafts (ed) are never touched.
  g.useEffect(()=>{const cur=stlr.current,ids=Object.keys(cur);if(!ids.length||!L.d)return;let ch=!1;const nx={...cur};
    for(const id of ids){const en=cur[id];if(L.d===en.d0)continue;const row=L.d.find(x=>x.id===id);
      if(!row){delete nx[id];ch=!0;continue}
      if((row.version!==en.ver||en.ack)&&okPh(row,ph[id])){delete nx[id];ch=!0}}
    if(ch){setS(nx);if(!Object.keys(nx).length)setMsg(null)}},[L.d,ph,stl]);
  const val=(r,k)=>{const x=ed[r.id];return x&&x[k]!=null?x[k]:k==="rating"?(r.rating==null?"":String(r.rating)):k==="trips"?(r.trips==null?"":String(r.trips)):(r.member_since?String(r.member_since).slice(0,10):"")};
  const setF=(r,k,v)=>setEd(o=>({...o,[r.id]:{...(o[r.id]||{}),[k]:v}}));
  async function act(r,ok){
    if(bzr.current||stlr.current[r.id])return;
    let args={p_id:r.id,p_decision:ok?"approve":"reject",p_rating:null,p_trips:null,p_since:null,p_note:ok?null:(rj[r.id]||"admin_rejected"),p_version:r.version};
    if(ok){if(!okPh(r,phr.current[r.id])){setMsg(T("Both pictures have to load before you can approve. Use Retry under the pictures.","Las dos fotos deben cargar antes de aprobar. Use Reintentar bajo las fotos."));return}
      const rt=Number(val(r,"rating").replace(",",".")),tr=val(r,"trips"),sn=val(r,"since");
      if(val(r,"rating").trim()===""||!Number.isFinite(rt)||rt<0||rt>5){setMsg(T("Enter the rating from the screen, from 0 to 5.","Escriba la calificación de la pantalla, de 0 a 5."));return}
      if(tr!==""&&!(/^\d+$/.test(tr)&&Number(tr)<1e7)){setMsg(T("Trips must be a whole number.","Los viajes deben ser un número entero."));return}
      if(sn!==""&&!(/^\d{4}-\d{2}-\d{2}$/.test(sn)&&sn<=new Date().toISOString().slice(0,10)&&sn>="1950-01-01")){setMsg(T("Check the date.","Revise la fecha."));return}
      args={...args,p_rating:rt,p_trips:tr===""?null:Number(tr),p_since:sn===""?null:sn}}
    bzr.current=!0;setBz(r.id);setMsg(null);let res;
    try{res=await M.rpc("ride_platform_proof_review",args)}catch{res={error:{message:"net"}}}
    bzr.current=!1;setBz(null);const x=res&&res.error;
    if(!x){setDec(o=>({...o,[r.id]:ok?"approved":"rejected"}));L.reload();return}
    if(x.message==="stale_request"||x.code==="40001"){setS({...stlr.current,[r.id]:{ver:r.version,d0:L.d}});setMsg(T("This one changed while you were looking. Reload it, check both pictures, then decide again.","Esta cambió mientras la veía. Vuelva a cargarla, revise las dos fotos y decida de nuevo."));L.reload();return}
    // COMBO2 (MAX COMBO follow-up, cases 14/18): anything short of a definite refusal (42501 / 22023 / P0002 wrote nothing) may have been saved, or was decided
    // by someone else: the SAME unresolved gate as a stale proof. Both buttons stay off until a later successful read shows the row gone, or still pending with both pictures decoded.
    const dn=x.message==="already_decided"||x.message==="not_pending";
    if(!(x.code==="42501"||x.code==="22023"||x.code==="P0002")){setS({...stlr.current,[r.id]:{ver:r.version,d0:L.d,ack:!0}});
      setMsg(dn?T("Someone already decided this one. Both buttons stay off until the list has refreshed.","Alguien ya decidió esta. Los dos botones siguen apagados hasta que se actualice la lista."):T("We could not confirm this was saved. Both buttons stay off until the list has loaded again.","No pudimos confirmar que se guardó. Los dos botones siguen apagados hasta que la lista cargue de nuevo."));L.reload();return}
    setMsg(owAcErr(T,x));L.reload()
  }
  const list=L.d||[];
  return e.jsxs("section",{className:"space-y-3","data-ow":"admin-driving-proofs",children:[
    e.jsxs("div",{className:"card p-4",children:[e.jsx("h3",{className:"text-sm font-extrabold",children:T("Driving history proofs","Pruebas de historial de manejo")}),
      e.jsx("p",{className:"mt-1 text-[12.5px] leading-relaxed opacity-65",children:T("Drivers send two screenshots of their ride app. A person reads every one: type the rating, trips and date from the screen, then approve or reject. Approve publishes the rating riders see. Reject leaves any rating the driver already has.","Los conductores envían dos capturas de su app. Una persona lee cada una: escriba la calificación, los viajes y la fecha de la pantalla y luego apruebe o rechace. Aprobar publica la calificación que ven los pasajeros. Rechazar no cambia la calificación que el conductor ya tenga.")}),
      e.jsx("p",{className:"mt-2 text-[12.5px] font-bold","data-ow":"admin-proofs-count",children:L.d?L.er?T("Count may be out of date","El conteo puede estar desactualizado"):L.d.length?L.d.length+T(" waiting"," esperando"):T("Nothing waiting","Nada esperando"):L.er?T("Unavailable","No disponible"):T("Loading…","Cargando…")})]}),
    e.jsx(OwListState,{L,T,what:["driving history proofs","las pruebas de historial"]}),
    msg?e.jsx("p",{role:"alert","data-ow":"admin-proof-msg",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:msg}):null,
    list.map(r=>{const dc=dec[r.id],un=!!stl[r.id],off=!!bz||!!dc||un,p=ph[r.id],incomplete=un||!okPh(r,p);
      const why=OWPR_WHY[r.reason_code];
      return e.jsxs("article",{className:"card space-y-2 p-4","data-ow":"admin-proof-"+r.id,children:[
        e.jsxs("div",{className:"flex items-baseline gap-2",children:[e.jsx("span",{className:"text-[14px] font-extrabold",children:r.driver_name||"—"}),e.jsx("span",{className:"text-[12.5px] font-bold opacity-70",children:r.platform}),e.jsx("span",{className:"ml-auto text-[11.5px] opacity-60",children:String(r.created_at||"").slice(0,16).replace("T"," ")})]}),
        why?e.jsx("p",{className:"text-[12.5px] font-semibold opacity-80",children:T(why[0],why[1])}):null,
        r.current_rating!=null?e.jsx("p",{className:"text-[12.5px] opacity-70","data-ow":"admin-proof-current",children:T("Driver's current published rating: ","Calificación publicada hoy: ")+r.current_rating+" ★"}):null,
        e.jsx(OwPhotos,{paths:[r.account_path,r.rating_path],outside:1,ck:ckOf(r),bucket:"ride-platform-proofs",lab:[T("Account screen","Pantalla de cuenta"),T("Rating screen","Pantalla de calificación")],T,onState:v=>setPh(o=>({...o,[r.id]:v}))},ckOf(r)),
        e.jsxs("div",{className:"grid grid-cols-3 gap-2",children:[
          [["rating",T("Rating","Calificación"),"decimal"],["trips",T("Trips","Viajes"),"numeric"],["since",T("Since","Desde"),"text"]].map(([k,lb,im])=>e.jsxs("label",{className:"text-[12px] font-bold",children:[lb,e.jsx("input",{"data-ow":"admin-proof-"+k,inputMode:im,placeholder:k==="since"?"YYYY-MM-DD":"",value:val(r,k),disabled:off,onChange:x=>setF(r,k,x.target.value),className:"input mt-1 w-full text-base"})]},k))]}),
        e.jsx("p",{className:"text-[12px] opacity-60",children:T("Type what the screen shows. A suggested reading is filled in when there is one.","Escriba lo que muestra la pantalla. Aparece una lectura sugerida cuando la hay.")}),
        e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[
          e.jsx("button",{type:"button","data-ow":"admin-proof-approve",disabled:off||incomplete,"aria-busy":bz===r.id,onClick:()=>void act(r,!0),className:"btn-primary min-h-[44px] flex-1 disabled:opacity-50",children:bz===r.id?T("Saving…","Guardando…"):T("Approve and publish","Aprobar y publicar")}),
          e.jsx("select",{"data-ow":"admin-proof-reason",value:rj[r.id]||"admin_rejected",disabled:off,onChange:x=>setRj(o=>({...o,[r.id]:x.target.value})),className:"input min-h-[44px] text-[13px]",children:OWPR_REJ.map(([k,en,sp])=>e.jsx("option",{value:k,children:T(en,sp)},k))}),
          e.jsx("button",{type:"button","data-ow":"admin-proof-reject",disabled:off,onClick:()=>void act(r,!1),className:"btn-secondary min-h-[44px] flex-1 disabled:opacity-50",children:T("Reject","Rechazar")})]}),
        un&&!dc?e.jsxs("div",{role:"alert","data-ow":"admin-proof-unresolved",className:"text-[12.5px] font-bold",children:[stl[r.id]&&stl[r.id].ack?T("We could not confirm what happened to this one. Both buttons stay off until the list has loaded again and both pictures show. What you typed is kept.","No pudimos confirmar qué pasó con esta. Los dos botones siguen apagados hasta que la lista cargue de nuevo y se vean las dos fotos. Lo que escribió se conserva."):T("This one changed while you were looking. Both buttons stay off until the newest version and its two pictures have loaded. What you typed is kept.","Esta cambió mientras la veía. Los dos botones siguen apagados hasta que cargue la versión nueva y sus dos fotos. Lo que escribió se conserva."),
          e.jsx("button",{type:"button","data-ow":"admin-proof-retry",disabled:L.ld,onClick:L.reload,className:"ml-2 underline disabled:opacity-50",children:L.ld?T("Checking…","Revisando…"):T("Retry","Reintentar")}),
          L.er?e.jsx("span",{className:"block mt-1 text-rose-600 dark:text-rose-300",children:T("We could not reload it yet.","Aún no pudimos recargarla.")}):null]}):
        incomplete&&!dc?e.jsx("p",{className:"text-[12px] opacity-60",children:T("Approve unlocks when both pictures have loaded.","Aprobar se activa cuando cargan las dos fotos.")}):null,
        dc?e.jsx("p",{role:"status","data-ow":"admin-proof-done",className:"text-[13px] font-bold",children:dc==="approved"?T("Approved. The driver's rating is published.","Aprobado. La calificación del conductor quedó publicada."):T("Rejected. The driver can try again.","Rechazado. El conductor puede intentar de nuevo.")}):null
      ]},r.id)})
  ]})
}
