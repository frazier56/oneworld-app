const {open}=require('./lib.js');
const fs=require('fs');fs.mkdirSync('shots',{recursive:true});
const URL='http://127.0.0.1:8099/rides/request?to=22f15c21-2d4d-4d54-bea4-dfe546b22e7e';
const out=[];const ok=(n,c,d)=>{out.push((c?'PASS ':'FAIL ')+n+(d?'  '+d:''));};
(async()=>{
for(const w of [390,320])for(const lang of ['en','es'])for(const dark of [false,true]){
 const tag=`${w}-${lang}-${dark?'dark':'light'}`;
 const {br,p,c}=await open({w,h:w===390?844:568,lang,dark});
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForTimeout(800);
 const ins=p.locator('input').filter({hasNot:p.locator('x')});
 const addr=p.locator('input[placeholder="Search for an address"],input[placeholder="Buscar dirección"]');
 await addr.nth(0).fill('Parque Lleras, Medellin');await addr.nth(1).fill('Aeropuerto Olaya Herrera, Medellin');await p.waitForTimeout(3000);
 const body=await p.innerText('body');
 ok(tag+' lang',lang==='es'?/Elija su mapa/.test(body):/Choose your map/.test(body));
 ok(tag+' no old waze wording',!/Open route in Waze|Abrir ruta en Waze/i.test(body));
 const isDark=await p.evaluate(()=>document.documentElement.classList.contains('dark'));
 ok(tag+' theme',isDark===dark);
 const g=await p.locator('[data-ow=route-google]').boundingBox(),z=await p.locator('[data-ow=route-waze]').boundingBox();
 ok(tag+' buttons side by side & >=44',Math.abs(g.y-z.y)<2&&g.x<z.x&&g.height>=44&&z.height>=44&&g.width>=44,JSON.stringify([g.width|0,g.height|0,z.width|0,z.height|0]));
 const mapB=await p.evaluate(()=>{const e=document.querySelector('[data-ow=route-map]');const cs=getComputedStyle(e);return [cs.borderTopWidth,cs.borderTopColor]});
 ok(tag+' map hairline',mapB[0]==='1px',mapB.join(' '));
 const order=await p.evaluate(()=>{const a=document.querySelector('[data-ow=route-maps]'),b=document.querySelector('[data-ow=route-price]');return !!(a&&b&&(a.compareDocumentPosition(b)&4))});
 const pf=await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('[data-ow=route-price-row]')).fontSize));
 ok(tag+' price below buttons, big',order&&pf>=20,'font '+pf);
 const row=await p.evaluate(()=>document.querySelector('[data-ow=route-price]').textContent);
 ok(tag+' price text not in route summary',!(await p.evaluate(()=>/\$/.test(document.querySelector('[data-ow=route-unit-toggle]').parentElement.textContent))),row);
 // km/mi
 const d0=await p.evaluate(()=>document.querySelector('[data-ow=route-unit-toggle]').parentElement.textContent);
 ok(tag+' default km (CO)',/13\s*km/.test(d0),d0.slice(0,30));
 await p.locator('[data-ow=route-unit-toggle] button').nth(1).tap();await p.waitForTimeout(200);
 const d1=await p.evaluate(()=>document.querySelector('[data-ow=route-unit-toggle]').parentElement.textContent);
 ok(tag+' mi after toggle',/7\.8\s*mi|8\s*mi/.test(d1),d1.slice(0,30));
 const ls=await p.evaluate(()=>localStorage.getItem('ow_dist_unit'));ok(tag+' remembered',ls==='mi');
 // screenshot route card
 await p.locator('[data-ow=route-maps]').scrollIntoViewIfNeeded();
 await p.screenshot({path:`shots/map-${tag}.png`});
 // AM/PM
 const meas=async()=>p.evaluate(()=>{const t=document.querySelector('[data-ow=ampm-toggle]'),o=t.querySelector('[data-ow=ampm-outline]');const r=o.getBoundingClientRect(),cs=getComputedStyle(o);const tr=t.getBoundingClientRect();return JSON.stringify([r.x-tr.x,r.y-tr.y,r.width,r.height,tr.width,tr.height,cs.borderTopWidth,cs.borderTopColor,cs.borderRadius])});
 const am=await meas();await p.locator('[data-ow=ampm-toggle] button',{hasText:'PM'}).tap();await p.waitForTimeout(250);const pm=await meas();
 await p.locator('[data-ow=ampm-toggle]').scrollIntoViewIfNeeded();await p.screenshot({path:`shots/ampm-pm-${tag}.png`});
 await p.locator('[data-ow=ampm-toggle] button',{hasText:'AM'}).tap();await p.waitForTimeout(250);const am2=await meas();
 ok(tag+' AM/PM outline identical',am===pm&&pm===am2,am);
 // checkboxes
 const lab=lang==='es'?['Mascota grande','Mascota pequeña','Equipaje','Silla para niño','Bicicleta','Otro']:['Large pet','Small pet','Luggage','Child seat','Bike','Other'];
 ok(tag+' checkbox labels',lab.every(l=>body.includes(l)));
 await p.locator('[data-ow=ride-need-luggage]').tap();await p.locator('[data-ow=ride-need-other]').tap();
 ok(tag+' Other reveals text',await p.locator('[data-ow=ride-need-other-text]').count()===1);
 await p.locator('[data-ow=ride-need-other-text]').fill('Skis');
 await p.locator('[data-ow=ride-needs]').scrollIntoViewIfNeeded();await p.screenshot({path:`shots/notes-${tag}.png`});
 await br.close();
}
console.log(out.join('\n'));console.log('FAILS',out.filter(x=>x.startsWith('FAIL')).length);
})();
