import {calls,cfg,perm,mk} from './harness.mjs';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {act} from 'react';
const {OWSPLC}=await import('./SavedPlaces-Loc4.js');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let H=null,lang='en',root=null;
const fillImpl=(l,c,ll)=>{if(c!=='CO')return false;calls.fills.push({l,c,ll});return true};
function C(){const tk=React.useRef(0),lr=React.useRef("");H=OWSPLC(tk,lr,fillImpl,false,lang,()=>{calls.unpin++});return null}
async function mount(){const el=document.getElementById('root');root=createRoot(el);await act(async()=>{root.render(React.createElement(C))})}
async function unmount(){await act(async()=>{root.unmount()})}
function reset(){calls.geo=calls.near=calls.watch=calls.clear=calls.unpin=0;calls.fills.length=0;Object.assign(cfg,{fixDelay:5,fixAcc:20,geoDelay:5,nearDelay:5,rs:[],near:[],onGeo:null,onNear:null,noPlaces:false});perm.state='granted';perm.onchange=null;history.pushState({},'','/ride/request')}
const near=(o)=>({displayName:o.n,location:{lat:6.2,lng:-75.57},types:['apartment_building'],formattedAddress:o.a,addressComponents:o.c===undefined?[{types:['country'],shortText:'CO'}]:o.c});
const run=async()=>{await act(async()=>{H.run()});};
const settle=async(ms=150)=>{await act(async()=>{await sleep(ms)})};
await mount();
// S6: bad prior wire 1: Near residence with own address + unrelated reverse street 34 m away
reset();cfg.rs=[mk({a:'Carrera 43A #1-50, Medellín',t:['street_address'],dn:0.0003})];cfg.near=[near({n:'Contree Las Palmas',a:'Calle 16 #27-10, Las Palmas, Medellín'})];
await run();await settle();
ok(calls.fills.length===1&&calls.fills[0].l.includes('Contree Las Palmas')&&calls.fills[0].l.includes('Calle 16')&&!calls.fills[0].l.includes('43A'),'S6 near own record only: '+JSON.stringify(calls.fills));ok(H.s==='ok'||H.s==='approx','S6 state '+H.s);
// S6b: Near lacks address+country, reverse street is far (2435m): unresolved pin, neutral label, no far street
reset();cfg.rs=[mk({a:'Calle Lejos 5, Medellín',t:['street_address'],dn:0.0219})];cfg.near=[near({n:'Edificio X',a:null,c:[]})];
await run();await settle();
ok(calls.fills.length===1&&calls.fills[0].l==='Pin on the map'&&calls.fills[0].ll.pin===true&&H.s==='pin'&&H.at==='Pin on the map','S6b pin EN: '+JSON.stringify(calls.fills)+H.s);
// es-CO neutral label
lang='es';await unmount();await mount();reset();cfg.rs=[mk({a:'Calle Lejos 5, Medellín',t:['route'],dn:0.0219})];cfg.near=[];await run();await settle();
ok(calls.fills.length===1&&calls.fills[0].l==='Pin en el mapa'&&H.s==='pin','S6c pin ES: '+JSON.stringify(calls.fills)+H.s);lang='en';await unmount();await mount();
// S6d same-place nearby complete reverse label (34 m, no Near)
reset();cfg.rs=[mk({a:'Carrera 43A #1-50, Medellín',t:['street_address'],dn:0.0003})];cfg.fixAcc=20;await run();await settle();
ok(calls.fills.length===1&&calls.fills[0].l.startsWith('Carrera 43A')&&H.s!=='pin','S6d nearby complete reverse '+JSON.stringify(calls.fills));
// S6e foreign country -> away, no fill
reset();cfg.rs=[mk({a:'Main St 1, Miami',t:['street_address'],c:'US'})];await run();await settle();ok(calls.fills.length===0&&H.s==='away','S6e foreign: '+H.s);
// S6f no provider
reset();cfg.rs=null;cfg.noPlaces=true;await run();await settle();ok(calls.fills.length===0&&H.s==='fail','S6f no provider: '+H.s);
// S1 departure after fix released but before teardown: path changes, fix delivered
reset();cfg.fixDelay=40;await act(async()=>{H.run()});history.pushState({},'','/rides');await settle(120);
ok(calls.geo===0&&calls.near===0&&calls.fills.length===0,'S1 departure: geo '+calls.geo+' near '+calls.near);
history.pushState({},'','/ride/request');await settle(100);ok(calls.geo===0&&calls.near===0&&calls.fills.length===0&&H.s!=='find','S1b quick re-entry cannot revive: '+calls.geo+H.s);
// S2 departure during geocode
reset();cfg.geoDelay=60;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];cfg.near=[near({n:'N',a:'Calle 1 #2-3, M'})];cfg.onGeo=()=>{setTimeout(()=>history.pushState({},'','/rides'),10)};
await run();await settle(200);ok(calls.geo===1&&calls.near===0&&calls.fills.length===0,'S2 departure during geocode: near '+calls.near);
history.pushState({},'','/ride/request');await settle(100);ok(calls.near===0&&calls.fills.length===0,'S2b re-entry');
// S3 departure during Near
reset();cfg.nearDelay=60;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];cfg.near=[near({n:'N',a:'Calle 1 #2-3, M'})];cfg.onNear=()=>{setTimeout(()=>history.pushState({},'','/rides'),10)};
await run();await settle(250);ok(calls.near===1&&calls.fills.length===0,'S3 departure during near: fills '+calls.fills.length);
// S4 link click to other path during geocode
reset();cfg.geoDelay=60;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];cfg.near=[near({n:'N',a:'Calle 1 #2-3, M'})];
await act(async()=>{H.run()});await settle(20);document.getElementById('lnk').dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true}));await settle(250);
ok(calls.near===0&&calls.fills.length===0,'S4 anchor click departure: near '+calls.near);
// S4b same-path anchor click does not abort
reset();cfg.geoDelay=40;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];await act(async()=>{H.run()});await settle(10);document.getElementById('same').dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true}));await settle(200);ok(calls.fills.length===1,'S4b same path click keeps run: '+calls.fills.length);
// S5 permission denied during run
reset();cfg.geoDelay=60;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];await act(async()=>{H.run()});await settle(20);perm.state='denied';perm.onchange&&perm.onchange();await settle(200);ok(calls.fills.length===0,'S5 permission revoked: fills '+calls.fills.length);
// S7 pin then permission change -> unpin
reset();cfg.rs=[];cfg.near=[];cfg.rs=[mk({a:'X',t:['route'],dn:0.0219})];await run();await settle();ok(H.s==='pin','S7 pin');perm.state='denied';perm.onchange&&perm.onchange();await settle(50);ok(calls.unpin===1&&H.s==='idle','S7 unpin on permission change: '+calls.unpin+H.s);
// S8 drag to unresolved pin; and drag obsolete after departure
reset();cfg.rs=[mk({a:'X',t:['route'],dn:0.0219})];await act(async()=>{await H.mv({lat:6.21,lng:-75.57})});await settle(20);ok(calls.fills.length===1&&calls.fills[0].ll.pin&&H.s==='pin','S8 drag unresolved pin '+H.s);
reset();cfg.geoDelay=60;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];cfg.near=[near({n:'N',a:'Calle 1 #2-3, M'})];cfg.onGeo=()=>{setTimeout(()=>history.pushState({},'','/rides'),10)};await act(async()=>{H.mv({lat:6.21,lng:-75.57})});await settle(250);ok(calls.near===0&&calls.fills.length===0,'S8b drag departure near '+calls.near+' fills '+calls.fills.length);
// S9 listeners cleaned: after run completes no leak (add/remove counts)
reset();const before=process._getActiveHandles?process._getActiveHandles().length:0;cfg.rs=[mk({a:'Carrera 43A #1-50',t:['street_address']})];await run();await settle(300);
const after=process._getActiveHandles?process._getActiveHandles().length:0;ok(after<=before+1,'S9 no leaked intervals '+before+'/'+after);
await unmount();
await mount();
// P4-B3: deliberate tap on already-denied permission shows denied message with zero provider calls
reset();perm.state='denied';await run();await settle(60);ok(H.s==='denied'&&calls.geo===0&&calls.near===0&&calls.fills.length===0&&calls.watch===0,'P4-B3 denied tap: s='+H.s+' geo='+calls.geo+' near='+calls.near+' watch='+calls.watch);
perm.state='granted';cfg.rs=[mk({a:'Carrera 43A #1-50, Medellín',t:['street_address'],dn:0.0003})];await run();await settle();ok(H.s==='ok'||H.s==='approx','P4-B3 grant then retry works: '+H.s);
console.log('hook tests',pass,'pass',fail,'fail');process.exit(fail?1:0);
