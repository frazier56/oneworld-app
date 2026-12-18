import{j as e,W as i,s as OWSB}from"./index-DpAwH6VP.js";
const CSS='[data-ow=ver-badge]{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;white-space:nowrap;font-size:12px;font-weight:700;line-height:1.2}[data-ow=ver-badge][data-v="1"]{color:#1565C0}[data-ow=ver-badge][data-v="0"]{color:#5B6370}.dark [data-ow=ver-badge][data-v="1"]{color:#7DB8FF}.dark [data-ow=ver-badge][data-v="0"]{color:#A3ABB8}[data-ow=ver-badge] svg{flex-shrink:0;display:block}';
try{if(typeof document<"u"&&!document.getElementById("ow-ver-css3")){const t=document.createElement("style");t.id="ow-ver-css3";t.textContent=CSS;document.head.appendChild(t)}}catch{}
export function OwVerBadge({verified:v,lang:l}){
if(v!==!0&&v!==!1)return null;
return e.jsxs("span",{"data-ow":"ver-badge","data-v":v?"1":"0",children:[v?e.jsxs("svg",{width:15,height:15,viewBox:"0 0 16 16","aria-hidden":!0,focusable:"false",children:[e.jsx("circle",{cx:8,cy:8,r:8,fill:"#1976D2"}),e.jsx("path",{d:"M4.7 8.3l2.2 2.2 4.4-4.8",fill:"none",stroke:"#fff",strokeWidth:1.9,strokeLinecap:"round",strokeLinejoin:"round"})]}):null,i(l,v?"Verified":"Unverified",v?"Verificado":"Sin verificar")]})}

export async function owV3Merge(list){
if(!Array.isArray(list)||!list.length)return list;
const ids=list.map(d=>d&&d.driver_id).filter(x=>typeof x==="string").slice(0,100);
const strip=x=>{if(!x||typeof x!=="object")return x;const{verified_v3:_a,...r}=x;return r};
if(!ids.length)return list.map(strip);
let m=null;
try{
const r=await Promise.race([Promise.resolve(OWSB.rpc("ride_driver_verified_v3",{p_ids:ids})),new Promise(k=>setTimeout(()=>k({error:{message:"timeout"}}),3e3))]);
if(r&&!r.error&&Array.isArray(r.data)){m=new Map();for(const d of r.data){if(d&&typeof d.driver_id==="string"&&d.v===3&&(d.verified_v3===!0||d.verified_v3===!1))m.set(d.driver_id,d.verified_v3)}}
}catch{m=null}
return list.map(x=>{const y=strip(x);return m&&y&&m.has(y.driver_id)?{...y,verified_v3:m.get(y.driver_id)}:y});
}
