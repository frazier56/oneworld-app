p='/tmp/relob/index-DpAwH6VP.js'
s=open(p,encoding='utf8').read()
def sub1(s,old,new,label):
    n=s.count(old); assert n==1,(label,n); return s.replace(old,new)
s=sub1(s,'[f,b]=m.useState(null),[v,k]=m.useState(!1),w=(e.reviewee_name??"")','[f,b]=m.useState(null),[v,k]=m.useState(!1),[owSub,owSetSub]=m.useState(null),w=(e.reviewee_name??"")','state')
eff=('m.useEffect(()=>{if(e.app!=="oneride"||e.about_role!=="driver"||!e.source_id)return;let E=!0;'
 'C.from("ride_requests").select("dropoff, pickup_at").eq("id",e.source_id).maybeSingle().then(({data:P})=>{if(!E||!P)return;'
 'const T=P.dropoff&&P.dropoff.label?String(P.dropoff.label).split(",")[0]:"",L=P.pickup_at?new Date(P.pickup_at).toLocaleDateString(n==="en"?"en":"es-CO",{weekday:"long"}):"";'
 'owSetSub(L&&T?L+" → "+T:T||L||null)}).catch(()=>{});return()=>{E=!1}},[e.source_id]),')
s=sub1(s,';m.useEffect(()=>{let E=!0;return C.from("review_tag_catalog")',';'+eff+'m.useEffect(()=>{let E=!0;return C.from("review_tag_catalog")','effect')
s=sub1(s,'children:a1(n,e,w)})]}),a.jsx("div",{className:"mt-4 flex justify-center gap-1.5"',
 'children:e.app==="oneride"&&e.about_role==="driver"?u(n,"Rate your trip","Califique su viaje"):a1(n,e,w)}),owSub&&a.jsx("p",{className:"mt-1 text-[14px] opacity-65",children:owSub})]}),a.jsx("div",{className:"mt-4 flex justify-center gap-1.5"','title')
s=sub1(s,'a.jsx("p",{className:"mt-3 text-center text-[12px] opacity-60",children:u(n,"Hidden until you both review, or for 7 days."',
 'r>0&&r<=3&&x.length>0&&o.length===0&&a.jsx("p",{role:"status",className:"mt-2 text-center text-[12.5px] font-bold opacity-70",children:u(n,"Pick at least one reason.","Elija al menos un motivo.")}),a.jsx("p",{className:"mt-3 text-center text-[12px] opacity-60",children:u(n,"Hidden until you both review, or for 7 days."','hint')
s=sub1(s,'disabled:p||!r,onClick:()=>void _()','disabled:p||!r||r<=3&&x.length>0&&o.length===0,onClick:()=>void _()','btn')
s=sub1(s,'async function _(){if(!r||p)return;g(!0),b(null);const{error:E}=await C.rpc("submit_member_review"','async function _(){if(!r||p||r<=3&&x.length>0&&o.length===0)return;g(!0),b(null);const{error:E}=await C.rpc("submit_member_review"','guard')
open(p,'w',encoding='utf8').write(s); print('ok')
