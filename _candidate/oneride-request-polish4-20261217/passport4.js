const {open}=require('./lib.js');
const A='22f15c21-2d4d-4d54-bea4-dfe546b22e7e',B='33f15c21-2d4d-4d54-bea4-dfe546b22e7f';
const rows=[{driver_id:A,full_name:'Esneyder de Jesús',photo_url:null,score:59.4,ride_rating:4.8,ride_reviews:12,year:2017,make:'Toyota',model:'4Runner',colour:'White',verified:true,public_service:false,is_luxury:false},
{driver_id:B,full_name:'Carlos Ruiz',photo_url:null,score:71.2,ride_rating:null,ride_reviews:0,year:2020,make:'Kia',model:'Rio',colour:'Gray',verified:false,public_service:false,is_luxury:false}];
const out=[];const ok=(n,c,d)=>{out.push((c?'PASS ':'FAIL ')+n+(d&&!c?'  '+JSON.stringify(d).slice(0,400):''))};
const json=o=>({status:200,contentType:'application/json',body:JSON.stringify(o)});
(async()=>{
for(const [w,h] of [[320,568],[390,844]])for(const lang of ['en','co'])for(const dark of [false,true]){
 const tag=`${w}-${lang}-${dark?'dark':'light'}`,es=lang!=='en';
 const {br,p,c}=await open({w,h,lang:es?'es':'en',dark});
 let cardMode='ok',calls=[];const delayA=1500;
 await p.route(/rpc\/ride_public_drivers/,r=>r.fulfill(json(rows)));
 await p.route(/rpc\/ride_driver_classes/,r=>r.fulfill(json([])));
 await p.route(/rpc\/ride_driver_card/,async r=>{const id=JSON.parse(r.request().postData()||'{}').p_driver;calls.push(id);
  if(cardMode==='fail')return r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'});
  if(cardMode==='late'&&id===A){await new Promise(x=>setTimeout(x,delayA));return r.fulfill(json([{driving_since:'2019-03-01',licence_on_file:true,platforms:[]}]))}
  return r.fulfill(json([{driving_since:'2021-05-01',licence_on_file:false,platforms:[]}]))});
 await p.goto(`http://127.0.0.1:8099/rides/request?to=${A},${B}`,{waitUntil:'networkidle'});await p.waitForTimeout(900);
 const rowA=()=>p.locator(`[data-selected-driver="${A}"]`),rowB=()=>p.locator(`[data-selected-driver="${B}"]`),dlg=()=>p.locator('[data-ow=driver-passport]');
 const T=s=>es?s[1]:s[0];
 ok(tag+' hint visible',(await p.innerText('body')).includes(T(['Tap a driver to see his passport.','Toque un conductor para ver su pasaporte.'])));
 ok(tag+' rows are buttons',await rowA().evaluate(e=>e.tagName)==='BUTTON'&&await rowB().evaluate(e=>e.tagName)==='BUTTON');
 await rowA().scrollIntoViewIfNeeded();
 await rowA().tap();await dlg().waitFor({timeout:8000}).catch(()=>{});
 ok(tag+' tap row opens passport',await dlg().count()===1);
 if(await dlg().count()){
  const txt=(await dlg().innerText()).toLowerCase();
  ok(tag+' passport title/name/score',txt.includes(T(['Driver passport','Pasaporte de conductor']).toLowerCase())&&txt.includes('esneyder de jesús')&&/59/.test(txt),txt.slice(0,200));
  ok(tag+' close + choose + profile',await p.locator('[data-ow=driver-passport-close]').count()===1&&/Chosen|Elegido/.test(await p.locator('[data-ow=driver-passport-choose]').innerText())&&(await p.locator('[data-ow=driver-passport-profile]').getAttribute('href')||'').includes('/p/'+A));
  const bb=await dlg().boundingBox();ok(tag+' fits width',bb&&bb.x>=-0.5&&bb.x+bb.width<=w+0.5,bb);
  ok(tag+' theme',await p.evaluate(()=>document.documentElement.classList.contains('dark'))===dark);
  await p.waitForTimeout(500);
  ok(tag+' card loaded (licence row)',/Not verified yet|Sin verificar/.test(await dlg().innerText()));
  await p.screenshot({path:`shot-${tag}.png`});
  // focus trap
  let esc=true;for(let i=0;i<12;i++){await p.keyboard.press('Tab');if(!(await p.evaluate(()=>!!document.activeElement&&!!document.activeElement.closest('[data-ow=driver-passport]'))))esc=false}
  for(let i=0;i<6;i++){await p.keyboard.press('Shift+Tab');if(!(await p.evaluate(()=>!!document.activeElement&&!!document.activeElement.closest('[data-ow=driver-passport]'))))esc=false}
  ok(tag+' Tab/Shift+Tab trapped inside dialog',esc);
  // choose toggle off
  await p.locator('[data-ow=driver-passport-choose]').tap();await p.waitForTimeout(500);
  ok(tag+' choose off -> button says Choose and URL drops driver',/^(Choose|Elegir)/.test((await p.locator('[data-ow=driver-passport-choose]').innerText()).trim())&&!p.url().includes(A)&&p.url().includes(B),p.url());
  await p.locator('[data-ow=driver-passport-choose]').tap();await p.waitForTimeout(500);
  ok(tag+' choose on again -> Chosen and URL has both',/Chosen|Elegido/.test(await p.locator('[data-ow=driver-passport-choose]').innerText())&&p.url().includes(A)&&p.url().includes(B),p.url());
  await p.keyboard.press('Escape');await p.waitForTimeout(500);
  ok(tag+' Escape closes',await dlg().count()===0);
  ok(tag+' focus restored to row',await p.evaluate(a=>document.activeElement&&document.activeElement.getAttribute('data-selected-driver')===a,A));
 }
 // double tap
 await rowB().tap();await rowB().tap({timeout:1500}).catch(()=>{});await p.waitForTimeout(700);
 ok(tag+' double tap -> one dialog',await dlg().count()===1,await dlg().count());
 await p.locator('[data-ow=driver-passport-close]').tap().catch(()=>{});await p.waitForTimeout(400);
 ok(tag+' close button closes + focus on row B',await dlg().count()===0&&await p.evaluate(a=>document.activeElement&&document.activeElement.getAttribute('data-selected-driver')===a,B));
 // backdrop closes
 await rowA().tap();await dlg().waitFor();await p.touchscreen.tap(5,5);await p.waitForTimeout(400);
 ok(tag+' backdrop tap closes',await dlg().count()===0);
 // failed read -> retry
 cardMode='fail';calls=[];await rowA().tap();await dlg().waitFor();await p.waitForTimeout(900);
 const errOk=await p.locator('[data-ow=driver-passport-error]').count()===1&&(await dlg().innerText()).includes('Esneyder de Jesús');
 ok(tag+' failed read shows retry and keeps driver details (not blank)',errOk);
 cardMode='ok';await p.locator('[data-ow=driver-passport-retry]').tap().catch(()=>{});await p.waitForTimeout(800);
 ok(tag+' retry recovers',await p.locator('[data-ow=driver-passport-error]').count()===0&&/Not verified yet|Sin verificar/.test(await dlg().innerText())&&calls.length===2,calls.length);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 // late reply for previously tapped driver
 cardMode='late';calls=[];await rowA().tap();await dlg().waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(250);
 await rowB().tap();await dlg().waitFor();await p.waitForTimeout(2200);
 const tb=await dlg().innerText();
 ok(tag+' late reply for A does not leak into B',tb.includes('Carlos Ruiz')&&/Not verified yet|Sin verificar/.test(tb)&&!/Verified|Verificada/.test(tb.replace(/Not verified yet|Sin verificar/g,'')),tb.slice(0,300));
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await br.close();
}
// chunk load failure + retry (one config)
{const {br,p}=await open({w:390,h:844,lang:'en',dark:false});let block=true;
 await p.route(/rpc\/ride_public_drivers/,r=>r.fulfill(json(rows)));await p.route(/rpc\/ride_driver_classes/,r=>r.fulfill(json([])));
 await p.route(/rpc\/ride_driver_card/,r=>r.fulfill(json([{driving_since:'2021-05-01',licence_on_file:true,platforms:[]}])));
 await p.route(/Drivers-[A-Za-z0-9_-]+\.js/,r=>block?r.abort():r.continue());
 await p.goto(`http://127.0.0.1:8099/rides/request?to=${A}`,{waitUntil:'networkidle'});await p.waitForTimeout(800);
 await p.locator(`[data-selected-driver="${A}"]`).tap();await p.waitForTimeout(1200);
 ok('chunk failure shows retry alert',await p.locator('[data-ow=passport-load-error]').count()===1);
 block=false;await p.locator('[data-ow=passport-load-retry]').tap();await p.waitForTimeout(1500);
 ok('chunk retry opens passport and clears alert',await p.locator('[data-ow=driver-passport]').count()===1&&await p.locator('[data-ow=passport-load-error]').count()===0);
 await br.close();}
// Drivers page still opens passport from the same shared component
{const {br,p}=await open({w:390,h:844,lang:'en',dark:true});
 await p.route(/rpc\/ride_public_drivers/,r=>r.fulfill(json(rows)));await p.route(/rpc\/ride_driver_classes/,r=>r.fulfill(json([])));
 await p.route(/rpc\/ride_driver_card/,r=>r.fulfill(json([{driving_since:'2021-05-01',licence_on_file:true,platforms:[]}])));
 await p.goto('http://127.0.0.1:8099/rides/drivers',{waitUntil:'networkidle'});await p.waitForTimeout(800);
 await p.locator('[data-ow=driver-open]').first().tap();await p.waitForTimeout(900);
 ok('Drivers page passport still opens',await p.locator('[data-ow=driver-passport]').count()===1&&/Verified/.test(await p.locator('[data-ow=driver-passport]').innerText()));
 await br.close();}
console.log(out.join('\n'));console.log('FAILS',out.filter(x=>x.startsWith('FAIL')).length,'of',out.length);
})();
