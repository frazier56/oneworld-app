import sys,re
src=sys.argv[1]; out=sys.argv[2]; kind=sys.argv[3]
s=open(src).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    assert n==cnt,("count",n,"for",old[:90])
    s=s.replace(old,new)
if kind=="request":
    rep('import{OWSHBlock}from"./SavedHome-Sp7.js";','import{OWSHBlock}from"./SavedHome-Sp8.js";')
    # field targeting: no reset per chip click; role only changes on real field focus
    rep('OWSHpk=(rl,p)=>{OWSHfr.current="drop";if(rl!=="pick"){OWSPpd(p);return}',
        'OWSHpk=(rl,p)=>{p&&p.sv&&typeof p.label==="string"&&OWSHsav.current.add(p.label.trim());if(rl!=="pick"){OWSPpd(p);return}')
    # volatile provenance helpers
    rep('OWSHfr=r.useRef("drop"),OWSHqk=r.useRef(0),',
        'OWSHfr=r.useRef("drop"),OWSHqk=r.useRef(0),OWSHsav=r.useRef(new Set()),OWSHis=x=>OWSHsav.current.has(String(x==null?"":x).trim()),OWSHgg=()=>{const o=OWGG();if(OWSHis(i))o.pu=null;if(OWSHis(u))o.dr=null;o.st=o.st.map((g,ix)=>OWSHis(d[ix])?null:g);return o},OWSHhs=async(l,sn)=>{const m=String(sn)+"|"+String(l).trim();try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(m));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}catch{let h=5381;for(let k=0;k<m.length;k++)h=(h*33^m.charCodeAt(k))>>>0;return"f"+h.toString(16)}},')
    # draft (sessionStorage)
    rep('sessionStorage.setItem(DK,JSON.stringify({since:Date.now(),pu:i,st:d,dr:u,dt:E,',
        'sessionStorage.setItem(DK,JSON.stringify({since:Date.now(),pu:OWSHis(i)?"":i,st:d.map(x=>OWSHis(x)?"":x),dr:OWSHis(u)?"":u,dt:E,')
    rep('ak:OWAK,gg:OWGG(),...OWSX()}))}catch{}},[i,d,u,E','ak:OWAK,gg:OWSHgg(),...OWSX()}))}catch{}},[i,d,u,E')
    # pending submission: one record builder, saved addresses omitted, attempt identity opaque
    rep('const s=Date.now();let KP=!1,OWFL=!1;',
        'const s=Date.now();let KP=!1,OWFL=!1;const OWSHlh=OWSHis(i)?await OWSHhs(i,s):null,OWSHrec=()=>({label:OWSHlh?"\\u00b7":i.trim(),lh:OWSHlh||void 0,vi:OWSHis(i)?null:VI,since:s,rt:RT&&!LG,pu:OWSHis(i)?"":i,st:d.map(x=>OWSHis(x)?"":x),dr:OWSHis(u)?"":u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWSHgg(),...OWSX()});')
    rep('localStorage.setItem(PK(),JSON.stringify({label:i.trim(),vi:VI,since:s,rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG(),...OWSX()}))',
        'localStorage.setItem(PK(),JSON.stringify(OWSHrec()))')
    rep('setUN({label:i.trim(),vi:VI,since:s,rt:RT&&!LG,pu:i,st:d,dr:u,dt:E,tm:$,no:B,md:m,of:L,ck:CK,lx:LX,gg:OWGG(),...OWSX()})','setUN(OWSHrec())')
    rep('const y=n.asked.find(g=>g.pickup.label===UN.label&&Date.parse(g.created_at)>UN.since-6e4);',
        'const OWSHh=UN.lh?await Promise.all(n.asked.map(g=>OWSHhs(g.pickup.label,UN.since))):null,y=n.asked.find((g,ix)=>(UN.lh?OWSHh[ix]===UN.lh:g.pickup.label===UN.label)&&Date.parse(g.created_at)>UN.since-6e4);')
    # last pickup (localStorage)
    rep('r.useEffect(()=>{const lb=i.trim();try{if(lb){{const gg=OWGL(lb,"pu");',
        'r.useEffect(()=>{const lb=i.trim();try{if(lb&&OWSHis(lb)){OWPKs.current=null;localStorage.removeItem("ow_ride_lastpu_"+P)}else if(lb){{const gg=OWGL(lb,"pu");')
    # sign-out / owner change clears provenance
    rep('const f=()=>{OWSHqk.current++,OWSPdq.current++};f(),window.addEventListener("ow-sp-signout",f);',
        'const f=()=>{OWSHqk.current++,OWSPdq.current++,OWSHsav.current.clear()};f(),window.addEventListener("ow-sp-signout",f);')
else:
    # ---------- SavedHome ----------
    rep('const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;',
        'const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;\n'
        '/* SAVEDPLACES8: one stable id per owner and favorite (home, work, or the normalized place), so a lost reply followed by the same Add can only ever upsert the same row. */\n'
        'function h128(str){let h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;for(let i=0,k;i<str.length;i++){k=str.charCodeAt(i);h1=h2^Math.imul(h1^k,597399067);h2=h3^Math.imul(h2^k,2869860233);h3=h4^Math.imul(h3^k,951274213);h4=h1^Math.imul(h4^k,2716044179)}h1=Math.imul(h3^(h1>>>18),597399067);h2=Math.imul(h4^(h2>>>22),2869860233);h3=Math.imul(h1^(h3>>>17),951274213);h4=Math.imul(h2^(h4>>>19),2716044179);return[(h1^h2^h3^h4)>>>0,(h2^h1)>>>0,(h3^h1)>>>0,(h4^h1)>>>0]}\n'
        'function detId(uid,kind,key){const a=h128("sp8|"+uid+"|"+kind+"|"+key),b=h128("sp8b|"+key+"|"+kind+"|"+uid),x=a.concat(b).map(n=>n.toString(16).padStart(8,"0")).join("");const v="89ab"[parseInt(x[16],16)&3];return x.slice(0,8)+"-"+x.slice(8,12)+"-5"+x.slice(13,16)+"-"+v+x.slice(17,20)+"-"+x.slice(20,32)}')
    rep('const[S,setS]=R.useState(()=>({s:uid?"load":"off",items:[],note:"",off:!1}))','const[S,setS]=R.useState(()=>({s:uid?"load":"off",items:[],note:"",off:!1,stale:!1}))')
    rep('setS({s:uid?"load":"off",items:[],note:"",off:!1});','setS({s:uid?"load":"off",items:[],note:"",off:!1,stale:!1});')
    rep('ref.current=[];setS({s:"off",items:[],note:"",off:!1});','ref.current=[];setS({s:"off",items:[],note:"",off:!1,stale:!1});')
    rep('const g=gone(r);setS(x=>({...x,s:x.s==="ok"?"ok":"err",off:g}));return}','const g=gone(r);setS(x=>({...x,s:x.s==="ok"?"ok":"err",off:g,stale:x.s==="ok"}));return}')
    rep('put({s:"ok",items:fromRows(r.data),off:!1})},[]);','put({s:"ok",items:fromRows(r.data),off:!1,stale:!1})},[]);')
    # save(): deterministic id, reconcile after an uncertain reply
    old_start='let id=prev?prev.id:uuid();'
    new_start='let id=prev?prev.id:detId(t.uid,kind,kind==="place"?p.k:"");'
    rep(old_start,new_start)
    rep('let r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"});\nif(r.error&&r.error.code==="23505"&&kind!=="place"){',
        'let r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"});\n'
        'if(r.error&&!prev&&kind==="place"&&(r.error.code==="23505"||r.error.code==="42501")){/* the derived id belongs to someone else: use a random one */id=uuid();r=await DB.from(TBL).upsert([row(id)],{onConflict:"id"})}\n'
        'if(r.error&&r.error.code==="23505"&&kind!=="place"){')
    rep('if(!alive(t))return{ok:!1,why:"stale"};\nif(r.error){if(gone(r))setS(x=>({...x,off:!0}));return{ok:!1,why:"net"}}\nconst it={id,kind,label:p.label',
        'if(!alive(t))return{ok:!1,why:"stale"};\n'
        'if(r.error&&(!r.error.code||r.status===0||r.status>=500||r.status===408)){/* the reply may have been lost after the row was written: look before saying anything */\n'
        'let q=null;try{q=await DB.from(TBL).select(SEL).eq("id",id).eq("user_id",t.uid).limit(1)}catch{q={error:{code:"net"}}}\n'
        'if(!alive(t))return{ok:!1,why:"stale"};\n'
        'if(q&&!q.error&&Array.isArray(q.data)){const rw=q.data[0];if(rw&&String(rw.id).toLowerCase()===id&&rw.label===p.label)r={error:null};else return{ok:!1,why:"net"}}else return{ok:!1,why:"unk"}}\n'
        'if(r.error){if(gone(r))setS(x=>({...x,off:!0}));return{ok:!1,why:"net"}}\nconst it={id,kind,label:p.label')
    rep('return{s:S.s,items:S.items,note:S.note,off:S.off,retry,','return{s:S.s,items:S.items,note:S.note,off:S.off,stale:S.stale,retry,')
    # shortcuts and saved screen mark saved-origin addresses
    rep('onPick(rl==="pick"?"pick":"drop",{label:it.label,c:it.c,cs:it.cs,lat:it.lat,lng:it.lng});','onPick(rl==="pick"?"pick":"drop",{label:it.label,c:it.c,cs:it.cs,lat:it.lat,lng:it.lng,sv:typeof it.id==="string"&&UUID.test(it.id)});')
    # editor: keep the chosen address and offer Retry on the same id
    rep('done=R.useRef(!1),mt=R.useRef(!0);','done=R.useRef(!1),mt=R.useRef(!0),[pend,setPend]=R.useState(null);')
    rep('w==="net"?T(e,"Could not save. Check your connection and try again.","No se pudo guardar. Revisa tu conexión e inténtalo de nuevo."):T(e,"That address',
        'w==="unk"?T(e,"We could not confirm it saved. Tap Retry. It will not be saved twice.","No pudimos confirmar el guardado. Toca Reintentar. No se guardará dos veces."):w==="net"?T(e,"Could not save. Check your connection and try again.","No se pudo guardar. Revisa tu conexión e inténtalo de nuevo."):T(e,"That address')
    old_sel='''const sel=async s=>{const id=s&&s.placeId,fl=s&&typeof s.full==="string"?s.full.trim():"";
if(!id||!fl||done.current||!lr.current)return;
const g=s.guard||{},cc=String(g.country||"").toUpperCase(),ok=/^[A-Z]{2}$/.test(cc);
done.current=!0;setBusy(!0);setErr("");
const r=await onSave({label:fl,c:ok?cc:null,cs:ok?"place":null,lat:g.lat,lng:g.lng});
if(!mt.current)return;
setBusy(!1);
if(!r.ok){done.current=!1;if(r.why==="busy"||r.why==="stale")return;setErr(bad(r.why));return}
onClose(r)};'''
    new_sel='''const doSave=async pl=>{if(done.current||!lr.current)return;
done.current=!0;setBusy(!0);setErr("");setPend(null);
const r=await onSave(pl);
if(!mt.current)return;
setBusy(!1);
if(!r.ok){done.current=!1;if(r.why==="busy"||r.why==="stale")return;setPend(pl);setErr(bad(r.why));return}
onClose(r)};
const sel=async s=>{const id=s&&s.placeId,fl=s&&typeof s.full==="string"?s.full.trim():"";
if(!id||!fl||done.current||!lr.current)return;
const g=s.guard||{},cc=String(g.country||"").toUpperCase(),ok=/^[A-Z]{2}$/.test(cc);
doSave({label:fl,c:ok?cc:null,cs:ok?"place":null,lat:g.lat,lng:g.lng})};'''
    rep(old_sel,new_sel)
    rep('onChange:v=>{setVal(v);setErr("")},','onChange:v=>{setVal(v);setErr("");setPend(null)},')
    rep('err?X.jsx("p",{role:"alert",style:{marginTop:10,fontSize:13.5,fontWeight:600},children:err},"er"):busy?',
        'err?X.jsxs("div",{style:{marginTop:10},children:[X.jsx("p",{role:"alert",style:{fontSize:13.5,fontWeight:600,margin:0},children:err}),pend?X.jsx("button",{type:"button",onClick:G(()=>doSave(pend)),"data-ow":"saved-save-retry",className:"ow-tap ow-edge border rounded-full",style:{marginTop:10,minHeight:44,padding:"0 20px",fontSize:14,fontWeight:700,background:"transparent",color:"inherit"},children:T(e,"Retry","Reintentar")}):null]},"er"):busy?')
    # stale notice on the Saved screen
    rep('else if(st.s==="load")kids.push(X.jsx("p",{role:"status","data-ow":"saved-loading",',
        'else if(st.stale)kids.push(X.jsxs("div",{...msgS,"data-ow":"saved-stale",children:[X.jsx("span",{style:{fontSize:13.5,opacity:.8},children:T(e,"Could not refresh. Showing the last saved places we loaded.","No se pudo actualizar. Mostrando los últimos lugares guardados que cargamos.")}),X.jsx("button",{type:"button",onClick:G(st.retry),"data-ow":"saved-stale-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]},"un"));\nelse if(st.s==="load")kids.push(X.jsx("p",{role:"status","data-ow":"saved-loading",')
    # stale notice on the shortcut row
    rep('X.jsx("button",{type:"button",onClick:st.retry,"data-ow":"saved-row-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]}):null,',
        'X.jsx("button",{type:"button",onClick:st.retry,"data-ow":"saved-row-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]}):st.s==="ok"&&st.stale?X.jsxs("div",{role:"status","data-ow":"saved-row-stale",style:{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",marginTop:6},children:[X.jsx("span",{style:{fontSize:12.5,opacity:.75},children:T(e,"Could not refresh. Showing the last saved places we loaded.","No se pudo actualizar. Mostrando los últimos lugares guardados que cargamos.")}),X.jsx("button",{type:"button",onClick:st.retry,"data-ow":"saved-row-stale-retry",className:"ow-tap text-[13px] font-bold underline underline-offset-4",style:{background:"transparent",color:"inherit",border:0,minHeight:44},children:T(e,"Retry","Reintentar")})]}):null,')
open(out,'w').write(s)
print("ok",kind,len(s))
