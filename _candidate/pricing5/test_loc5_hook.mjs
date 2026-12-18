import {calls,cfg,perm,mk} from './harness.mjs';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {act} from 'react';
const {OWSPLC}=await import('./SavedPlaces-Loc5.js');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let H=null,root=null,TK=null,LR=null;
const fill=(l,c,ll)=>{calls.fills.push({l,c,ll});return true};
function C(){const tk=React.useRef(0),lr=React.useRef("");TK=tk;LR=lr;H=OWSPLC(tk,lr,fill,true,'en',()=>{calls.unpin++});return null}
async function mount(){root=createRoot(document.getElementById('root'));await act(async()=>{root.render(React.createElement(C))})}
async function unmount(){await act(async()=>{root.unmount()})}
function reset(){calls.geo=calls.near=calls.watch=calls.clear=calls.unpin=0;calls.fills.length=0;Object.assign(cfg,{fixDelay:5,fixAcc:20,geoDelay:5,nearDelay:5,rs:[mk({a:'Carrera 43A #1-50, Medellín',t:['street_address'],dn:0.0003})],near:[],onGeo:null,onNear:null,noPlaces:false});perm.state='granted';perm.onchange=null;history.pushState({},'','/ride/request')}
const w=async ms=>{await act(async()=>{await sleep(ms)})};
// A: automatic startup alone runs once
reset();await mount();await w(700);ok(calls.watch===1&&calls.fills.length===1,'A auto once: watch='+calls.watch+' fills='+calls.fills.length);await w(700);ok(calls.watch===1,'A still one after re-wait');await unmount();
// B: explicit tap inside the 350 ms window consumes the timer: exactly one provider call
reset();await mount();await w(100);await act(async()=>{H.run()});await w(900);ok(calls.watch===1&&calls.fills.length===1,'B tap before timer: watch='+calls.watch+' fills='+calls.fills.length);await unmount();
// C: denied explicit tap then delayed timer must not erase the denied message
reset();perm.state='denied';await mount();await w(100);await act(async()=>{H.run()});await w(50);ok(H.s==='denied','C denied shown '+H.s);await w(800);ok(H.s==='denied'&&calls.watch===0&&calls.geo===0,'C denied kept: '+H.s+' watch='+calls.watch);await unmount();
// D: automatic work active; deliberate tap replaces it once; auto cannot replace the explicit watch
reset();cfg.fixDelay=300;await mount();await w(450);ok(calls.watch===1,'D auto started '+calls.watch);await act(async()=>{H.run()});await w(30);ok(calls.watch===2&&calls.clear>=1,'D explicit replaced auto once: watch='+calls.watch+' clear='+calls.clear);await w(900);ok(calls.watch===2&&calls.fills.length===1,'D one fill (explicit only): watch='+calls.watch+' fills='+calls.fills.length);await unmount();
// E: typed/edited label before the timer: no run
reset();await mount();LR.current='Calle 10 #5-5';await w(700);ok(calls.watch===0&&H.s==='idle','E edit cancels auto: '+calls.watch+H.s);await unmount();
// F: route change before the timer: no run
reset();await mount();history.pushState({},'','/ride/other');await w(700);ok(calls.watch===0,'F route change: '+calls.watch);await unmount();
// G: newer Request intent before the timer: no run
reset();await mount();TK.current++;await w(700);ok(calls.watch===0,'G newer intent: '+calls.watch);await unmount();
// H: pin move (edit) before the timer consumes it
reset();await mount();await w(100);await act(async()=>{H.mv({lat:6.2,lng:-75.57})});await w(900);ok(calls.watch===0,'H mv consumes timer, no auto geolocation: '+calls.watch);await unmount();
// I: unmount before the timer
reset();await mount();await unmount();await w(700);ok(calls.watch===0,'I unmount cancels: '+calls.watch);
// J: eligibility is checked before kill(): a delayed auto cannot cancel an active explicit watch (simulate timer firing late via direct re-entry impossible; assert denied explicit then new explicit still works)
reset();cfg.fixDelay=400;await mount();await w(100);await act(async()=>{H.run()});await w(100);ok(calls.watch===1&&H.s==='find','J explicit active '+H.s);await w(800);ok(calls.clear===1&&calls.fills.length===1&&calls.watch===1,'J explicit completes unharmed: clear='+calls.clear+' fills='+calls.fills.length);await unmount();
console.log('loc5 hook',pass,'pass',fail,'fail');process.exit(fail?1:0)
