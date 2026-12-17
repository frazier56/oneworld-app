const {open}=require('./lib.js');
(async()=>{const {br,p}=await open({w:390,h:844,lang:'en'});const reqs=new Set();p.on('request',r=>{const u=new URL(r.url());if(u.origin==='http://127.0.0.1:8099')reqs.add(u.pathname.slice(1))});const errs=[];p.on('pageerror',e=>errs.push(e.message));
for(const path of ['/rides/request?to=22f15c21-2d4d-4d54-bea4-dfe546b22e7e','/rides/vehicle']){await p.goto('http://127.0.0.1:8099'+path,{waitUntil:'networkidle'});await p.waitForTimeout(1500);console.log(path,(await p.innerText('body')).replace(/\s+/g,' ').slice(0,140))}
console.log([...reqs].filter(x=>/^(Request|Vehicle|Drivers|PlacesAny|PriceStepper|RideDetail|MyEvents|Wallet)-/.test(x)).join(' '));console.log('errors',errs.length,errs.slice(0,2).join('|'));await br.close()})();
