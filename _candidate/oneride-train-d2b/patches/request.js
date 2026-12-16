const {rd,wr,rep}=require("../lib.js");
const F="Request-6sqAxFOz.js";let s=rd(F);
// derived class/luxury from chosen drivers
s=rep(s,'[CK,setCK]=r.useState("regular"),[LX,setLX]=r.useState(!1),','[,setCK]=r.useState("regular"),[,setLX]=r.useState(!1),OWDC=(()=>{let b=0,l=!1;for(const q of h){const x=Math.max(0,CL.indexOf(q.vehicle_class||"regular"));x>b&&(b=x),q.is_luxury&&(l=!0)}return{c:CL[b],l}})(),CK=OWDC.c,LX=OWDC.l,');
// warnings state + list, errors
s=rep(s,'const x=Number(L),c=[];','const[OWAK,setOWAK]=r.useState({}),OWFL=h.filter(q=>q.ow_pres&&q.has_presence).map(q=>{const nm=y=>String(y||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().trim();let why=null,det=null;if(q.away_until&&String(q.away_until).slice(0,10)>=E)why="away",det=String(q.away_until).slice(0,10);else if(q.city&&i.trim().length>=3&&!nm(i).includes(nm(q.city)))why="area",det=q.city;return why?{id:q.driver_id,key:q.driver_id+":"+why,name:(q.full_name||"").trim()||a(e,"This driver","Este conductor"),why,det}:null}).filter(Boolean),x=Number(L),c=[];OWFL.forEach(q=>{OWAK[q.key]||c.push(v(e,"Tap Still ask or Remove for {0}.","Toque Pedir igual o Quitar para {0}.",[q.name]))});');
// message text and create call
s=rep(s,'CK!=="regular"||LX?a(e,"Car: ","Carro: ")+CN(e,CK,LX):"",','');
s=rep(s,',text:re,cls:CK,lux:LX});',',text:re});');
// draft dirty + draft persist
s=rep(s,'||RT||CK!=="regular"||LX||m!=="offer"||H)','||RT||Object.keys(OWAK).length||m!=="offer"||H)');
s=rep(s,'ck:CK,lx:LX}))}catch{}},[i,d,u,E,$,RT,B,m,L,H,CK,LX,l,P]);','ck:CK,lx:LX,ak:OWAK}))}catch{}},[i,d,u,E,$,RT,B,m,L,H,CK,LX,OWAK,l,P]);');
s=rep(s,'D.ck&&CL.includes(D.ck)&&setCK(D.ck);setLX(!!D.lx);','D.ak&&typeof D.ak=="object"&&setOWAK(D.ak);');
// replace the car-class section
const a=s.indexOf('t.jsxs("section",{className:"card mt-3 space-y-3 !p-4","data-ow":"ride-car-class"');
const b=s.indexOf('t.jsxs("section",{className:"card mt-3 space-y-4 !p-4",children:[t.jsx(je,{value:m');
if(a<0||b<0||b<a)throw new Error("section bounds");
const warn='OWFL.length>0&&t.jsx("section",{"data-ow":"ride-driver-warn",className:"card mt-3 space-y-3 !p-4",children:OWFL.map(q=>t.jsxs("div",{"data-ow":"ride-warn-row","data-driver":q.id,className:"rounded-2xl border-2 p-3",style:{borderColor:"rgba(245,158,11,.6)",background:"rgba(245,158,11,.1)"},children:[t.jsx("p",{className:"text-[13.5px] font-semibold leading-snug",children:q.why==="away"?v(e,"{0} is away until {1}. Still ask?","{0} está fuera hasta el {1}. ¿Pedirle igual?",[q.name,new Date(q.det+"T12:00:00").toLocaleDateString(e==="en"?"en-US":"es-CO",{weekday:"short",month:"short",day:"numeric"})]):v(e,"{0} is not in your area (now in {1}). Still ask?","{0} no está en su zona (ahora en {1}). ¿Pedirle igual?",[q.name,q.det])}),OWAK[q.key]?t.jsx("p",{role:"status","data-ow":"ride-warn-ack",className:"mt-2 text-[12.5px] font-bold opacity-80",children:a(e,"OK, we will still ask.","Listo, se lo pediremos igual.")}):t.jsxs("div",{className:"mt-2 flex flex-wrap gap-2",children:[t.jsx("button",{type:"button","data-ow":"ride-warn-ask",onClick:()=>setOWAK(y=>({...y,[q.key]:!0})),className:"ow-tap ow-edge rounded-xl border px-4 py-2 text-[13.5px] font-bold",children:a(e,"Still ask","Pedir igual")}),t.jsx("button",{type:"button","data-ow":"ride-warn-remove",onClick:()=>{const rest=h.map(y=>y.driver_id).filter(y=>y!==q.id);T(D("oneride","/request"+(rest.length?"?to="+rest.join(","):"")),{replace:!0})},className:"ow-tap ow-edge rounded-xl border px-4 py-2 text-[13.5px] font-bold",children:a(e,"Remove","Quitar")})]})]},q.id))}),';
const car='t.jsxs("section",{className:"card mt-3 space-y-1 !p-4","data-ow":"ride-car-class",children:[t.jsx("span",{className:"block text-[14px] font-semibold opacity-70",children:a(e,"Car type","Tipo de carro")}),t.jsx("p",{"data-ow":"ride-car-note",className:"text-[13.5px] leading-snug",children:h.some(y=>y.ow_cls)?v(e,"Set by your driver\'s car: {0}.","Según el carro de su conductor: {0}.",[CN(e,CK,LX)]):a(e,"Your driver\'s car sets the price.","El carro de su conductor define el precio.")})]}),';
s=s.slice(0,a)+warn+car+s.slice(b);
wr(F,s);
