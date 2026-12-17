// zero-shift test: scroll position and layout before/after picking date/hour/minute, trigger partly clipped at bottom
const {open}=require('./lib.js');
(async()=>{const res=[];
for(const [w,h] of [[390,844],[320,568]]){
 for(const which of ['date','hour','minute','ampm']){
  const {br,p}=await open({w,h});
  await p.goto('http://127.0.0.1:8099/rides/request',{waitUntil:'networkidle'});await p.waitForTimeout(1000);
  const trig=()=>which==='date'?p.locator('button',{hasText:/Dec 17, 2026/}).first():which==='hour'?p.locator('button',{hasText:/^08$/}).first():which==='minute'?p.locator('button',{hasText:/^00$/}).first():p.locator('button',{hasText:/^PM$/}).first();
  // scroll so trigger is clipped ~40px below viewport bottom edge but its top part still tappable
  const clip=await p.evaluate(([which,h])=>{const sc=document.querySelector('.ow-no-sideways');const btn=[...document.querySelectorAll('button')].find(b=>which==='date'?/Dec 17, 2026/.test(b.textContent):which==='hour'?b.textContent.trim()==='08':which==='minute'?b.textContent.trim()==='00':b.textContent.trim()==='PM');const r=btn.getBoundingClientRect();const target=h-150; sc.scrollTop+= r.top-target; window.scrollBy(0,0);return Math.round(btn.getBoundingClientRect().top)},[which,h]);
  await p.waitForTimeout(400);
  const snap=()=>p.evaluate(()=>{const sc=document.querySelector('.ow-no-sideways');return {win:window.scrollY,sc:sc.scrollTop,vv:window.visualViewport.offsetTop}});
  const before=await snap();
  const t=trig();const box=await t.boundingBox();
  await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await p.waitForTimeout(600);
  const opened=await snap();
  if(which==='date')await p.locator('[role=dialog] button').filter({hasText:/^(18|19|20)$/}).first().tap();
  else if(which==='hour'||which==='minute')await p.locator('[role=dialog] button').filter({hasText:/^(09|15|30)$/}).first().tap();
  await p.waitForTimeout(800);
  const after=await snap();
  res.push({w,which,clipTop:clip,before,opened,after,shift:Math.abs(after.sc-before.sc)+Math.abs(after.win-before.win)+Math.abs(after.vv-before.vv)});
  await br.close();}}
console.log(res.map(r=>JSON.stringify(r)).join('\n'));
process.exit(res.some(r=>r.shift!==0)?1:0)})();
