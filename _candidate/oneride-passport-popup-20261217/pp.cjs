const {open}=require('./lib.js');
const fs=require('fs');
const A='22f15c21-2d4d-4d54-bea4-dfe546b22e7e';
const rows=[{driver_id:A,full_name:'Esneyder de Jesús Cardona Arboleda',photo_url:null,score:59.4,ride_rating:null,ride_reviews:0,year:2017,make:'Toyota',model:'4Runner',colour:'Blanco',vehicle_class:'small_suv',class_confirmed:true,verified:false,public_service:false,is_luxury:false,plate:'ABC123',license_plate:'ABC123'}];
const json=o=>({status:200,contentType:'application/json',body:JSON.stringify(o)});
const out=[];const ok=(n,c,d)=>out.push((c?'PASS ':'FAIL ')+n+(d!==undefined&&!c?'  '+JSON.stringify(d).slice(0,300):''));
(async()=>{
fs.mkdirSync('/tmp/ppu_work/shots',{recursive:true});
for(const [w,h] of [[320,568],[360,740],[390,844]])for(const lang of ['en','es'])for(const dark of [false,true]){
 const tag=`${w}-${lang}-${dark?'dark':'light'}`;
 const {br,p,c}=await open({w,h,lang,dark});
 await p.route(/rpc\/ride_public_drivers/,r=>r.fulfill(json(rows)));await p.route(/rpc\/ride_driver_classes/,r=>r.fulfill(json([{driver_id:A,confirmed_class:'small_suv',suggested_class:null,is_luxury:false}])));
 await p.route(/rpc\/ride_driver_card/,r=>r.fulfill(json([{driving_since:'2021-05-01',licence_on_file:true,platforms:[]}])));
 await p.route(/rest\/v1\/member_reviews/,r=>r.fulfill(json([])));
 await p.goto('http://127.0.0.1:8123/rides/drivers',{waitUntil:'networkidle'});await p.waitForTimeout(700);
 await p.locator('[data-ow=driver-open]').first().tap();await p.waitForTimeout(1400);
 const dl=p.locator('[data-ow=driver-passport]');
 ok(tag+' opens',await dl.count()===1);
 if(await dl.count()){
  const bb=await dl.boundingBox();
  ok(tag+' margins L/R >=15px',bb.x>=15&&w-(bb.x+bb.width)>=15,bb);
  ok(tag+' width <=420',bb.width<=421,bb);
  ok(tag+' fits viewport vertically',bb.y>=0&&bb.y+bb.height<=h,bb);
  const x=await p.locator('[data-ow=driver-passport-close]').boundingBox();
  ok(tag+' X inside dialog top-right',x&&x.x+x.width<=bb.x+bb.width&&x.y>=bb.y,[x,bb]);
  for(const k of ['choose','profile']){const bx=await p.locator('[data-ow=driver-passport-'+k+']').boundingBox();ok(tag+' '+k+' inside dialog',bx&&bx.x>=bb.x&&bx.x+bx.width<=bb.x+bb.width+0.5&&bx.y+bx.height<=bb.y+bb.height+0.5,[bx,bb]);}
  const txt=(await dl.innerText()).replace(/\u00a0/g,' ');
  ok(tag+' no separate reviews section',await p.locator('[data-ow=driver-passport-reviews]').count()===0);
  ok(tag+' car line in header',/2017 Toyota 4Runner, Blanco/.test(txt),txt.slice(0,300));
  ok(tag+' driver + car type in header',lang==='en'?/Driver · Small SUV/.test(txt):/Conductor · /.test(txt),txt.slice(0,300));
  ok(tag+' no Car / Car type rows',!/\n(Car|Carro)\s*\n/.test(txt)&&!/Car type|Tipo de carro/.test(txt),txt.slice(0,500));
  ok(tag+' no plate shown',!/ABC123|plate|placa/i.test(txt));
  const nm=await p.evaluate(()=>{const h=document.querySelector('[data-ow=driver-passport] h3');return h?{sw:h.scrollWidth,cw:h.clientWidth,ov:getComputedStyle(h).textOverflow,ws:getComputedStyle(h).whiteSpace,h:h.getBoundingClientRect().height,t:h.textContent}:null});
  ok(tag+' full name wraps, not cut',nm&&nm.ws==='normal'&&nm.sw<=nm.cw+1&&/Arboleda/.test(nm.t),nm);
  const ov=await p.evaluate(()=>{const d=document.querySelector('[data-ow=driver-passport]').getBoundingClientRect();const bad=[];document.querySelectorAll('[data-ow=driver-passport] *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>d.right+1&&getComputedStyle(e).position!=='absolute')bad.push(e.tagName+':'+(e.textContent||'').slice(0,20))});return bad.slice(0,5)});
  ok(tag+' nothing overflows right edge',ov.length===0,ov);
  await p.screenshot({path:`/tmp/ppu_work/shots/${tag}.png`});
  await p.locator('[data-ow=driver-passport-close]').tap();await p.waitForTimeout(400);
  ok(tag+' X closes',await dl.count()===0);
 }
 await br.close();
}
console.log(out.join('\n'));console.log('FAILS',out.filter(l=>l.startsWith('FAIL')).length,'of',out.length);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.message);process.exit(1)});
