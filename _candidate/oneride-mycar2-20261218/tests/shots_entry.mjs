import React from 'react';
import {createRoot} from 'react-dom/client';
import {H,OWSB,setCG} from './harness.mjs';
import {OwType,OwReq} from './veh_mod.mjs';
import {OwCars} from './adm_mod.mjs';
const q=new URLSearchParams(location.search);const lang=q.get('lang')||'en',view=q.get('view')||'car',mode=q.get('mode')||'light';
H.lang=lang==='es'?'co':'en';
document.documentElement.classList.toggle('dark',mode==='dark');
document.body.style.background=mode==='dark'?'#0B0F1A':'#FAFAF8';document.body.style.color=mode==='dark'?'#eee':'#111';
const car={make:'Lexus',model:'TX',year:2025,vehicle_class:'large_suv',is_luxury:false,verified_at:null};
H.handlers.ride_classify_car=()=>Promise.resolve({data:[{cls:'large_suv',lux_eligible:true,listed:true,seats:7}],error:null});
H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:q.get('pending')?{id:'r',to_class:'van',to_luxury:true,status:'pending',reason:'x',created_at:''}:null,error:null});
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[{id:'q1',vehicle_id:'v1',driver_name:'Lee Frazier',year:2025,make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',from_class:'regular',from_luxury:false,to_class:'large_suv',rev:1,fp:'f',to_luxury:true,reason:'It has three rows and seats seven adults.',status:'pending'}],error:null});
H.handlers.admin_ride_cars=()=>Promise.resolve({data:[{vehicle_id:'v1',driver_name:'Lee Frazier',year:2025,make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',class:'large_suv',luxury:false,class_source:'auto',class_review:false,verified_at:null,photo_outside_count:3,fp:'f',check:{id:'k',photo_outside_count:3,status:'needs_review',reason:null,photos:['o1','o2','o3','i1','i2','i3']}}],error:null});
H.handlers.sign=(p)=>Promise.resolve({data:p.map((x,i)=>q.get('fail')&&(i===1||i===4)?{path:x,signedUrl:null,error:'x'}:({path:x,signedUrl:'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#7aa"/><text x="10" y="55" font-size="18">${x}</text></svg>`)})),error:null});
const form={year:'2025',make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123'};
const App=()=>view==='admin'?React.createElement('div',{className:'p-3'},React.createElement(OwCars,{isAdmin:true,nonce:0})):React.createElement('div',{className:'p-3'},
  React.createElement('div',{className:'card mt-4 !p-4'},React.createElement(OwType,{e:lang,r:form,MK:'co',c:car})),
  React.createElement(OwReq,{e:lang,c:car,o:'u1'}));
createRoot(document.getElementById('root')).render(React.createElement(App));
if(q.get('open')){setTimeout(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Ask for a different|Pedir otro|Show photos|Ver fotos/.test(x.textContent));b&&b.click()},300)}
