import{j as e,W as i}from"./index-DpAwH6VP.js";
const CSS='[data-ow=ver-badge]{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;white-space:nowrap;font-size:12px;font-weight:700;line-height:1.2}[data-ow=ver-badge][data-v="1"]{color:#1565C0}[data-ow=ver-badge][data-v="0"]{color:#5B6370}.dark [data-ow=ver-badge][data-v="1"]{color:#7DB8FF}.dark [data-ow=ver-badge][data-v="0"]{color:#A3ABB8}[data-ow=ver-badge] svg{flex-shrink:0;display:block}';
try{if(typeof document<"u"&&!document.getElementById("ow-ver-css")){const t=document.createElement("style");t.id="ow-ver-css";t.textContent=CSS;document.head.appendChild(t)}}catch{}
export function OwVerBadge({verified:v,lang:l}){
if(v!==!0&&v!==!1)return null;
return e.jsxs("span",{"data-ow":"ver-badge","data-v":v?"1":"0",children:[v?e.jsxs("svg",{width:15,height:15,viewBox:"0 0 16 16","aria-hidden":!0,focusable:"false",children:[e.jsx("circle",{cx:8,cy:8,r:8,fill:"#1976D2"}),e.jsx("path",{d:"M4.7 8.3l2.2 2.2 4.4-4.8",fill:"none",stroke:"#fff",strokeWidth:1.9,strokeLinecap:"round",strokeLinejoin:"round"})]}):null,i(l,v?"Verified":"Unverified",v?"Verificado":"Sin verificar")]})}
