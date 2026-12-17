const {rd,wr,rep}=require("../lib.js");
const F="PriceStepper-DEtu9nDD.js";let s=rd(F);
s=rep(s,'const{lang:s}=S(),i=v.useRef(null),m=F().theme==="dark",','const{lang:s}=S(),i=v.useRef(null),[owBad,owSB]=v.useState(!1),m=F().theme==="dark",');
s=rep(s,'if(!t||!i.current)return;let d=!0;return D()','if(!t||!i.current)return;let d=!0;owSB(!1);return D()');
s=rep(s,'y.setDirections(p)}).catch(()=>{})}).catch(()=>{}),()=>{d=!1}','y.setDirections(p)}).catch(()=>{d&&owSB(!0)})}).catch(()=>{d&&owSB(!0)}),()=>{d=!1}');
s=rep(s,'children:[t?n.jsx("div",{ref:i,className:"h-44 w-full bg-ink/[0.05] dark:bg-white/[0.06]","aria-label":b(s,"Route map","Mapa de la ruta")}):','children:[t?owBad?n.jsx("div",{"data-ow":"route-map-fallback",role:"status",className:"p-4 text-[13.5px] font-bold opacity-70",children:b(s,"The map couldn\'t draw this route. Use Google Maps or Waze below.","No pudimos dibujar la ruta en el mapa. Use Google Maps o Waze abajo.")}):n.jsx("div",{ref:i,className:"h-44 w-full bg-ink/[0.05] dark:bg-white/[0.06]","aria-label":b(s,"Route map","Mapa de la ruta")}):');
wr(F,s);
