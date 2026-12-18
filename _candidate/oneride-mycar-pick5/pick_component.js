function owMissingFn(er){const m=String(er&&(er.message||"")||"").toLowerCase(),c=String(er&&er.code||"");return c==="PGRST202"||c==="42883"||c==="42P01"||m.includes("could not find the function")||(m.includes("function")&&m.includes("does not exist"))}
function owPickLoad(kind,mk,yr,q){
  if(kind==="model"&&!mk)return Promise.resolve({items:[]});
  const call=kind==="make"?OWSB.rpc("ride_car_make_search",{p_q:q,p_limit:12}):OWSB.rpc("ride_car_model_search",{p_make:mk,p_q:q,p_year:yr||null,p_limit:40});
  return Promise.resolve(call).then(({data:d,error:er})=>{if(er){if(owMissingFn(er))return{missing:!0,items:[]};throw er}
    return{items:(Array.isArray(d)?d:[]).map(x=>kind==="make"?{label:String(x.make),norm:owNrm(x.make_norm||x.make)}:{label:String(x.model),norm:owNrm(x.model_norm||x.model)}).filter(x=>x.label)}})}
function owSq(s){return owNrm(s).replace(/ /g,"")}
async function owExact(kind,mk,text,yr){try{const r=await owPickLoad(kind,mk,yr,text);if(r.missing)return{err:!0,missing:!0};const k=owSq(text),h=r.items.find(x=>owSq(x.label)===k||owSq(x.norm)===k);return h?{ok:!0,label:h.label,norm:h.norm}:{ok:!1}}catch{return{err:!0}}}
function OwPick({e,id,label,value,placeholder,disabled,accepted,unlisted,kindKey,loadFn,onText,onPick,onNot,needMsg}){
  const[open,setOpen]=l.useState(!1),[ld,setLd]=l.useState({k:"",items:[],st:"idle"}),[ac,setAc]=l.useState({k:"",i:-1}),sq=l.useRef(0),tm=l.useRef(0),ca=l.useRef(new Map()),lk=l.useRef({t:0,id:""}),curR=l.useRef(""),ref=l.useRef(null),lid=id+"-list",q=String(value||"").trim(),nq=owSq(q),cur=kindKey+"|"+nq;
  curR.current=cur;
  const fresh=ld.k===cur,st=fresh?ld.st:"load",items=fresh&&ld.st==="ok"?ld.items:[],act0=ac.k===cur?ac.i:-1,setAct=i=>setAc({k:cur,i});
  const run=(qq,imm)=>{clearTimeout(tm.current);const my=++sq.current,key=kindKey+"|"+owSq(String(qq||"").trim()),hit=ca.current.get(key);
    if(hit){setLd({k:key,items:hit,st:"ok"});return}
    tm.current=setTimeout(()=>{loadFn(qq).then(res=>{if(my!==sq.current)return;if(res.missing){setLd({k:key,items:[],st:"missing"});return}ca.current.set(key,res.items);setLd({k:key,items:res.items,st:"ok"})},()=>{if(my===sq.current)setLd({k:key,items:[],st:"err"})})},imm?0:160)};
  l.useEffect(()=>{sq.current++;clearTimeout(tm.current);if(open&&!disabled)run(value,!0)},[kindKey]);
  l.useEffect(()=>()=>{sq.current++;clearTimeout(tm.current)},[]);
  const exact=st==="ok"?items.find(x=>owSq(x.label)===nq||owSq(x.norm)===nq):null,opts=items.map(x=>({k:"o",label:x.label,norm:x.norm,key:cur})).concat(q&&!exact&&(st==="ok"||st==="err"||st==="missing")?[{k:"n",key:cur}]:[]),act=act0>=0&&act0<opts.length?act0:-1;
  const pick=o=>{if(o.key!==curR.current)return;const n=Date.now(),pid=o.key+"|"+(o.k==="n"?"n":o.norm);if(n-lk.current.t<350&&lk.current.id===pid)return;lk.current={t:n,id:pid};sq.current++;clearTimeout(tm.current);setOpen(!1);setAc({k:"",i:-1});if(o.k==="n")onNot(q);else onPick(o)};
  l.useEffect(()=>{if(!open||act<0)return;const L=document.getElementById(lid),el=document.getElementById(id+"-o"+act);if(!L||!el)return;if(el.offsetTop<L.scrollTop)L.scrollTop=el.offsetTop;else if(el.offsetTop+el.offsetHeight>L.scrollTop+L.clientHeight)L.scrollTop=el.offsetTop+el.offsetHeight-L.clientHeight},[act,open,cur,opts.length]);
  const onKey=ev=>{const k=ev.key;if(k==="ArrowDown"||k==="ArrowUp"){ev.preventDefault();if(!open){setOpen(!0);run(value,!0);return}if(!opts.length)return;setAct(k==="ArrowDown"?(act+1)%opts.length:(act<=0?opts.length-1:act-1))}
    else if(k==="Enter"){if(open){ev.preventDefault();if(act>=0&&opts[act])pick(opts[act]);else if(exact)pick({k:"o",label:exact.label,norm:exact.norm,key:cur})}else if(!accepted&&q)ev.preventDefault()}
    else if(k==="Escape"&&open){ev.preventDefault();ev.stopPropagation();setOpen(!1);setAc({k:"",i:-1})}
    else if(k==="Home"&&open&&opts.length){ev.preventDefault();setAct(0)}else if(k==="End"&&open&&opts.length){ev.preventDefault();setAct(opts.length-1)}};
  const need=!!q&&!accepted&&!open,sr=st==="load"?t(e,"Loading suggestions","Cargando sugerencias"):st==="ok"?(items.length?items.length+t(e," suggestions. Use the up and down arrows.",items.length===1?" sugerencia. Use las flechas arriba y abajo.":" sugerencias. Use las flechas arriba y abajo."):t(e,"No match. You can choose Not listed.","Sin coincidencias. Puede elegir No aparece.")):"";
  const ln={borderColor:"var(--control-line,rgba(11,15,26,.35))"},rowBase={display:"flex",alignItems:"center",minHeight:44,padding:"8px 14px",cursor:"pointer",overflowWrap:"anywhere",fontSize:16,textAlign:"left",width:"100%",background:"transparent",border:0,color:"inherit"};
  return a.jsxs("div",{className:"min-w-0","data-ow":"ride-pick-"+id,children:[
    a.jsx("label",{htmlFor:id,className:"mb-1.5 block text-[14px] font-semibold opacity-70",children:label}),
    a.jsxs("div",{style:{position:"relative"},children:[
    a.jsx("input",{ref:ref,id:id,className:"input w-full text-base",value:value,disabled:!!disabled,placeholder:placeholder,maxLength:40,autoComplete:"off",autoCorrect:"off",autoCapitalize:"words",spellCheck:!1,role:"combobox","aria-autocomplete":"list","aria-expanded":open,"aria-controls":lid,"aria-activedescendant":open&&act>=0?id+"-o"+act:void 0,"aria-invalid":need?!0:void 0,"aria-describedby":id+"-msg",
      onChange:ev=>{onText(ev.target.value);setOpen(!0);setAc({k:"",i:-1});run(ev.target.value,!1)},
      onFocus:()=>{if(disabled)return;setOpen(!0);run(value,!0)},
      onClick:()=>{if(disabled||open)return;setOpen(!0);run(value,!0)},
      onBlur:()=>{setOpen(!1);setAc({k:"",i:-1});if(!accepted&&exact&&fresh)onPick({k:"o",label:exact.label,norm:exact.norm,key:cur})},
      onKeyDown:onKey}),
    open&&!disabled?a.jsxs("div",{id:lid,role:"listbox","aria-label":label,"data-ow":"ride-pick-list",style:{position:"absolute",left:0,right:0,top:"100%",marginTop:4,zIndex:40,maxHeight:248,overflowY:"auto",overscrollBehavior:"contain",borderRadius:12,border:"1px solid",...ln,background:"var(--ow-surface-2,#fff)",color:"var(--ow-text,#0B0F1A)",boxShadow:"0 12px 32px rgba(0,0,0,.28)"},children:[
      st==="load"&&!opts.length?a.jsx("div",{style:{padding:"12px 14px",opacity:.7,fontSize:14},children:t(e,"Loading…","Cargando…")}):null,
      st==="err"?a.jsxs("div",{style:{padding:"10px 14px",fontSize:13.5,opacity:.85},children:[t(e,"Could not load the list. What you typed is kept. ","No se pudo cargar la lista. Lo que escribió se conserva. "),a.jsx("button",{type:"button",onMouseDown:ev=>ev.preventDefault(),onClick:()=>run(value,!0),style:{textDecoration:"underline",fontWeight:700,background:"transparent",border:0,color:"inherit",padding:"6px 0"},children:t(e,"Try again","Reintentar")})]}):null,
      st==="missing"?a.jsx("div",{style:{padding:"10px 14px",fontSize:13.5,opacity:.85},children:t(e,"The list is not available right now. Type it and choose Not listed. We will check it.","La lista no está disponible ahora. Escríbalo y elija No aparece. Lo revisaremos.")}):null,
      opts.map((o,i)=>a.jsx("div",{key:o.k==="n"?"nl":o.norm+i,id:id+"-o"+i,role:"option","aria-selected":i===act,onMouseDown:ev=>ev.preventDefault(),onClick:()=>pick(o),onMouseEnter:()=>setAct(i),style:{...rowBase,borderLeft:i===act?"3px solid #14b8a6":"3px solid transparent",background:i===act?"color-mix(in srgb, currentColor 12%, transparent)":"transparent",...(o.k==="n"?{borderTop:"1px solid",...ln,fontWeight:700,flexDirection:"column",alignItems:"flex-start",justifyContent:"center"}:{})},
        children:o.k==="n"?[a.jsx("span",{key:"a",children:t(e,"Not listed - ask admin","No aparece - preguntar al administrador")}),a.jsx("span",{key:"b",style:{fontWeight:400,fontSize:12.5,opacity:.7},children:t(e,"We will check \""+q+"\" before it is approved.","Revisaremos \""+q+"\" antes de aprobarlo.")})]:o.label}))]}):null,
    ]}),
    a.jsx("span",{"aria-live":"polite",style:{position:"absolute",width:1,height:1,overflow:"hidden",clip:"rect(0 0 0 0)",whiteSpace:"nowrap"},children:open?sr:""}),
    a.jsx("p",{id:id+"-msg","data-ow":"ride-pick-msg",className:"mt-1 text-[12.5px] leading-snug",style:need?{color:"#e11d48",fontWeight:600}:{opacity:.65},children:accepted&&unlisted?t(e,"Not listed. We will check it before it is approved.","No aparece. Lo revisaremos antes de aprobarlo."):need?needMsg:disabled?"":"\u00a0"})]})}
