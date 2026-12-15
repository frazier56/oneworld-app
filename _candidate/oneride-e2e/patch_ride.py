p='/tmp/relob/RideDetail-58TTOM8P.js'
s=open(p,encoding='utf8').read()
def sub1(s,old,new,label):
    n=s.count(old); assert n==1,(label,n); return s.replace(old,new)
fn=('function OwSos({ride:e,lang:o}){const[g,s]=m.useState(!1),[l,w]=m.useState(null);'
 'function share(){w(null);if(!navigator.geolocation){w("nogeo");return}'
 'navigator.geolocation.getCurrentPosition(async p=>{const u="https://maps.google.com/?q="+p.coords.latitude+","+p.coords.longitude,x=t(o,"I need help. My location: ","Necesito ayuda. Mi ubicación: ")+u;'
 'try{if(navigator.share){await navigator.share({text:x});w("ok")}else{await navigator.clipboard.writeText(x);w("copied")}}catch(_){w(_&&_.name==="AbortError"?null:"err")}},()=>w("nogeo"),{enableHighAccuracy:!0,timeout:8e3})}'
 'const msg=l==="copied"?t(o,"Location copied. Paste it into a message.","Ubicación copiada. Péguela en un mensaje."):l==="nogeo"?t(o,"We could not get your location. Allow location for this app.","No pudimos obtener su ubicación. Permita la ubicación para esta app."):l==="err"?t(o,"That did not send. Try again.","No se envió. Intente de nuevo."):null;'
 'return a.jsxs("div",{className:"space-y-2","data-ow":"ride-sos",children:[a.jsx("button",{type:"button",onClick:()=>s(x=>!x),"aria-expanded":g,className:"ow-tap min-h-[44px] w-full rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300",children:t(o,"Emergency","Emergencia")}),'
 'g&&a.jsxs(a.Fragment,{children:[a.jsx(le,{ride:e,lang:o}),a.jsx("button",{type:"button",onClick:share,className:"ow-tap ow-edge min-h-[44px] w-full rounded-xl border text-[14px] font-bold",children:t(o,"Send my location","Enviar mi ubicación")}),msg&&a.jsx("p",{role:"status",className:"text-[12.5px] font-semibold opacity-80",children:msg})]})]})}')
s=sub1(s,'function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){',fn+'function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){','fn')
s=sub1(s,'o&&e.completion_held_at&&C&&a.jsx(le,{ride:e,lang:r})]})}const tt=','o&&e.completion_held_at&&C&&a.jsx(le,{ride:e,lang:r}),(e.status==="in_progress"||e.status==="booked"&&O)&&a.jsx(OwSos,{ride:e,lang:r})]})}const tt=','use')
open(p,'w',encoding='utf8').write(s); print('ok')
