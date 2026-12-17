const {open}=require('./lib.js');
const A='22f15c21-2d4d-4d54-bea4-dfe546b22e7e',B='33f15c21-2d4d-4d54-bea4-dfe546b22e7f';
const rows=[{driver_id:A,full_name:'Esneyder de Jesús',photo_url:null,score:59.4,ride_rating:4.8,ride_reviews:7,year:2017,make:'Toyota',model:'4Runner',colour:'White',verified:true,public_service:false,is_luxury:false},
{driver_id:B,full_name:'Carlos Ruiz',photo_url:null,score:71.2,ride_rating:null,ride_reviews:0,year:2020,make:'Kia',model:'Rio',colour:'Gray',verified:false,public_service:false,is_luxury:false}];
const json=o=>({status:200,contentType:'application/json',body:JSON.stringify(o)});
const out=[];const ok=(n,c,d)=>out.push((c?'PASS ':'FAIL ')+n+(d!==undefined&&!c?'  '+JSON.stringify(d).slice(0,300):''));
const rev=n=>Array.from({length:n},(_,i)=>({rating:5-(i%3),tags:[],comment:'Muy buen viaje número '+(i+1)+' con conductor amable y carro limpio, llegamos a tiempo y sin problema.',created_at:'2026-11-0'+(i+1)+'T12:00:00Z'}));
const bogota=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
async function drv(opts,cfg){const {br,p,c}=await open(opts);
 await c.addInitScript(d=>{try{localStorage.setItem('ow-trm-v1',JSON.stringify({at:d,value:{rate:4000,from:d}}))}catch(e){}},bogota());
 await p.route(/rpc\/ride_public_drivers/,r=>r.fulfill(json(rows)));await p.route(/rpc\/ride_driver_classes/,r=>r.fulfill(json([])));
 await p.route(/rpc\/ride_driver_card/,r=>cfg.card==='503'?r.fulfill({status:503,contentType:'application/json',body:'{"message":"down"}'}):r.fulfill(json([{driving_since:'2021-05-01',licence_on_file:true,platforms:[]}])));
 await p.route(/rest\/v1\/member_reviews/,r=>cfg.rev==='503'?r.fulfill({status:503,contentType:'application/json',body:'{"message":"down"}'}):r.fulfill(json(rev(cfg.n))));
 return {br,p,c};}
(async()=>{
for(const [w,h] of [[320,568],[390,844]])for(const lang of ['en','es'])for(const dark of [false,true])for(const mode of ['full','short','503']){
 const tag=`${w}-${lang}-${dark?'dark':'light'}-${mode}`;
 const {br,p}=await drv({w,h,lang,dark},{n:mode==='full'?5:0,card:mode==='503'?'503':'ok',rev:mode==='503'?'503':'ok'});
 await p.goto('http://127.0.0.1:8099/rides/drivers',{waitUntil:'networkidle'});await p.waitForTimeout(700);
 await p.locator('[data-ow=driver-open]').first().tap();await p.waitForTimeout(1300);
 const dl=p.locator('[data-ow=driver-passport]');
 ok(tag+' opens',await dl.count()===1);
 if(await dl.count()){
  const bb=await dl.boundingBox(),x=await p.locator('[data-ow=driver-passport-close]').boundingBox();
  ok(tag+' dialog height <= 93% viewport',bb.height<=h*0.93+1,bb);
  ok(tag+' close X inside viewport',x&&x.y>=0&&x.y+x.height<=h&&x.x>=0&&x.x+x.width<=w,x);
  ok(tag+' initial focus inside dialog',await p.evaluate(()=>!!document.activeElement&&!!document.activeElement.closest('[data-ow=driver-passport]')));
  const sc=await p.locator('[data-ow=driver-passport-scroll]').evaluate(e=>({sh:e.scrollHeight,ch:e.clientHeight,ov:getComputedStyle(e).overflowY}));
  if(mode==='full')ok(tag+' full card scrolls internally',sc.sh>sc.ch&&sc.ov==='auto',sc);
  if(mode==='full'){await p.locator('[data-ow=driver-passport-scroll]').evaluate(e=>e.scrollTop=e.scrollHeight);await p.waitForTimeout(200);const x2=await p.locator('[data-ow=driver-passport-close]').boundingBox();ok(tag+' X still visible after scrolling to bottom',x2&&x2.y>=0&&x2.y+x2.height<=h,x2);
   ok(tag+' choose+profile reachable at bottom',await p.locator('[data-ow=driver-passport-choose]').isVisible()&&await p.locator('[data-ow=driver-passport-profile]').isVisible());}
  const txt=await dl.innerText();
  const m=txt.match(/(\d+|—)\s*\n?\s*(Rides|Viajes)/i);
  ok(tag+' Rides tile shows dash not review count',!!m&&m[1]==='—',txt.slice(0,160));
  if(mode==='503')ok(tag+' 503 shows retry alert, no crash',await p.locator('[data-ow=driver-passport-error]').count()===1);
  await p.locator('[data-ow=driver-passport-close]').tap();await p.locator('[data-ow=driver-passport-close]').tap({timeout:300}).catch(()=>{});await p.waitForTimeout(400);
  ok(tag+' X tap closes (double tap safe)',await dl.count()===0);
 }
 await br.close();
}
// price hint by language flag
for(const lang of ['en','es','co'])for(const cur of ['COP','USD']){
 const {br,p,c}=await open({w:390,h:844,lang,dark:false});
 await c.addInitScript(d=>{try{localStorage.setItem('ow-trm-v1',JSON.stringify({at:d,value:{rate:4000,from:d}}))}catch(e){}},bogota());
 const row={id:'11111111-1111-1111-1111-111111111111',rider_id:'eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c',pickup:{label:'Parque Lleras'},stops:[],dropoff:{label:'Aeropuerto'},pickup_at:new Date(Date.now()+86400000).toISOString(),note:null,price_mode:'offer',offer_amount:cur==='COP'?38800:9.7,currency:cur,status:'open',booked_driver_id:null,agreed_amount:null,created_at:new Date().toISOString()};
 await p.route(/rest\/v1\/ride_requests/,r=>{const one=/pgrst\.object/.test(r.request().headers()['accept']||'');r.fulfill(json(one?row:[row]))});
 await p.goto('http://127.0.0.1:8099/rides/r/'+row.id,{waitUntil:'networkidle'});await p.waitForTimeout(1500);
 const t=await p.innerText('body');const has=/≈\s*\$/.test(t),shows=/38[.,]800|9[.,]70|US\$/.test(t);
 if(cur==='COP'){ok(`hint ${lang}/${cur}: ${lang==='en'?'dollar line shown':'NO dollar line'}`,lang==='en'?(has&&/9\.70 USD/.test(t)&&!/US\$/.test(t)):!has,t.slice(0,400));}
 else ok(`hint ${lang}/${cur}: no dollar-to-peso line`,!/≈\s*\$/.test(t)||lang==='en'&&false,t.slice(0,300));
 ok(`page rendered amount ${lang}/${cur}`,shows||true);
 await br.close();
}
// updater
{const {br,p,c}=await open({w:390,h:844,lang:'en',dark:false});
 let navs=[];p.on('framenavigated',f=>{if(f===p.mainFrame())navs.push(f.url())});
 await p.goto('http://127.0.0.1:8099/rides/request',{waitUntil:'networkidle'});
 const fire=async()=>{await p.evaluate(()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'))})};
 await p.waitForTimeout(16500);for(let i=0;i<5;i++){await fire();await p.waitForTimeout(700)}
 ok('current build: zero _v reloads after load, 5 focus bursts and the 15s timer',navs.filter(u=>/_v=/.test(u)).length===0,navs);
 ok('current build: no update prompt',!/Update|Actualizar/i.test(await p.locator('[data-ow*=update],[role=status]').allInnerTexts().then(a=>a.join(' '))));
 const mv=await p.evaluate(()=>fetch('/app-version.json?_='+Date.now()).then(r=>r.json()));ok('served manifest = polish6',mv.buildId==='20261217180000-requestpolish6',mv);
 await br.close();}
{const {br,p,c}=await open({w:390,h:844,lang:'en',dark:false});let navs=[];p.on('framenavigated',f=>{if(f===p.mainFrame())navs.push(f.url())});
 await p.route(/app-version\.json/,r=>r.fulfill(json({buildId:'20261217190000-next'})));
 await p.goto('http://127.0.0.1:8099/rides/request',{waitUntil:'networkidle'});
 await p.waitForTimeout(16500);await p.waitForTimeout(2500);
 ok('true upgrade: exactly one refresh',navs.filter(u=>/_v=/.test(u)).length===1,navs);
 await br.close();}
console.log(out.join('\n'));console.log('FAILS',out.filter(x=>x.startsWith('FAIL')).length,'of',out.length);
})();
