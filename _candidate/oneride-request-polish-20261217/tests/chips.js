const {open}=require('./lib.js');
(async()=>{let n=0;
for(const lang of ['en','es'])for(const dark of [false,true]){
 global.__NOTE='[needs: large_pet, luggage, other=Skis]\nPlease wait at the blue gate';
 const {br,p}=await open({w:390,lang,dark});
 await p.goto('http://127.0.0.1:8099/rides/r/11111111-1111-1111-1111-111111111111',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
 const t=await p.locator('[data-ow=request-needs]').count()?await p.locator('[data-ow=request-needs]').innerText():'NONE';
 const raw=/\[needs:/.test(await p.innerText('body'));
 console.log(lang,dark?'dark':'light',JSON.stringify(t),'rawTagVisible=',raw);
 await p.screenshot({path:`shots/chips-${lang}-${dark?'dark':'light'}.png`});await br.close()}
})();
