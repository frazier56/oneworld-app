const {rd,wr,rep}=require("../lib.js");
const F="Home-TLrHK5hm.js";let s=rd(F);
s=rep(s,'dh as b}from"./index-DpAwH6VP.js";','dh as b,a as OWR,s as OWSB}from"./index-DpAwH6VP.js";');
s=rep(s,'sy=g(async()=>{try{if(!localStorage.getItem("oneride-mode-chosen"))m(t?"driver":"rider")}catch{}return 0},[t]),n=(()=>{try{return localStorage.getItem("oneride-mode-chosen")?n0:(t?"driver":"rider")}catch{return n0}})(),',
'OWK=i?"oneride-mode-chosen:"+i:null,OWV=(()=>{try{const v=OWK&&localStorage.getItem(OWK);return v==="driver"||v==="rider"?v:null}catch{return null}})(),n=OWV||(t?"driver":"rider"),owSync=OWR.useEffect(()=>{if(!i)return;try{localStorage.removeItem("oneride-mode-chosen")}catch{}(OWV||t!==void 0)&&n!==n0&&m(n)},[i,n,n0,OWV,t]),');
s=rep(s,'onClick:()=>{try{localStorage.setItem("oneride-mode-chosen","1")}catch{}m(n==="driver"?"rider":"driver")}','onClick:()=>{const nx=n==="driver"?"rider":"driver";try{OWK&&localStorage.setItem(OWK,nx)}catch{}m(nx)}');
s=rep(s,"your driver marks On the way and Arrived; you mark Started once you're in the car.","XX",0);
s=rep(s,"Your driver marks On the way and Arrived; you mark Started once you're in the car.","Your driver marks On the way and Arrived, then starts the ride once you're in the car.");
s=rep(s,"Su conductor marca En camino y Llegué; usted marca Iniciar cuando esté en el carro.","Su conductor marca En camino y Llegué, y luego inicia el viaje cuando usted esté en el carro.");
// presence card after drive-with section
s=rep(s,'t?s(a,"My car","Mi carro"):s(a,"Add my car","Agregar mi carro")]})]})]})]}),','t?s(a,"My car","Mi carro"):s(a,"Add my car","Agregar mi carro")]})]}),n==="driver"&&i&&t&&e.jsx(OwPresence,{lang:a,userId:i},i)]})]}),');
const pres=require("fs").readFileSync("/tmp/d2bwork/src/presence.js","utf8");
s=rep(s,'function p({title:a,rows:i,lang:n}){',pres+'function p({title:a,rows:i,lang:n}){');
wr(F,s);
