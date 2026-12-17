import React from 'react';
export const l=React;
const mk=(type,props,key)=>{const {children,...rest}=props||{};const ch=Array.isArray(children)?children:(children===undefined?[]:[children]);return React.createElement(type,{...rest,key:key},...ch.map((c,i)=>Array.isArray(c)?React.createElement(React.Fragment,{key:i},...c):c))};
export const a={jsx:mk,jsxs:mk,Fragment:React.Fragment}, e_=a;
export const t=(lang,en,es)=>lang==='es'?es:en;
export const NAMES={regular:['Regular','Estándar'],comfort:['Comfort','Confort'],small_suv:['Small SUV','SUV pequeña'],large_suv:['Large SUV','SUV grande'],van:['Van','Van']};
export const CL=Object.keys(NAMES);
export const CN=(e,k)=>NAMES[k][e==='es'?1:0];
export const CI=(e,k)=>'info '+k;
export const H={handlers:{},calls:[],tables:{},lang:'en'};
export const Rt=()=>({lang:H.lang});
const P=(v)=>Promise.resolve(v);
export const OWSB={
  rpc:(name,args)=>{H.calls.push([name,args]);const h=H.handlers[name];return h?h(args):P({data:null,error:null})},
  from:(tb)=>{const q={tb};const ch=()=>q;['select','eq','order','limit'].forEach(m=>q[m]=()=>q);q.maybeSingle=()=>{H.calls.push(['from:'+tb]);const h=H.handlers['from:'+tb];return h?h():P({data:null,error:null})};return q},
  functions:{invoke:(n,o)=>{H.calls.push(['fn:'+n,o.body]);const h=H.handlers['fn:'+n];return h?h(o.body):P({data:null,error:null})}},
  storage:{from:()=>({createSignedUrls:(p)=>{H.calls.push(['sign',p]);const h=H.handlers.sign;return h?h(p):P({data:p.map(x=>({path:x,signedUrl:'https://x/'+x})),error:null})}})}
};
export const M=OWSB, g=React, e=a;
export let CGimpl=()=>null;
export const setCG=f=>{CGimpl=f};
export const CG=(...x)=>CGimpl(...x);
