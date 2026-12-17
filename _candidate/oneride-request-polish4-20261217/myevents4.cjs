const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const variants={
  candidate:{origin:'http://127.0.0.1:8099',revision:'x',build:'20261217120000-requestpolish4',file:'MyEvents-mayu_mzA.js',sha:'99acaefe6cc097ae548bf2cd3dc9b2a71ac32b246a603d4b8410f175521858bf'},
  parent:{origin:'http://127.0.0.1:8098',revision:'x',build:'20261217080000-requestpolish3',file:'MyEvents-PyO9LAcO.js',sha:'3f23bd2c070e15da93362b24dca83c2bba4e05c83f07994b2a8cb82555568d6f'},
};
const uid='44444444-4444-4444-8444-444444444444';
const exp=Math.floor(Date.now()/1000)+3600;
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const user={id:uid,email:'event-time-qa@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email'},
  user_metadata:{full_name:'Synthetic Event Organizer'},created_at:'2026-02-01T00:00:00Z',email_confirmed_at:'2026-02-01T00:00:00Z'};
const token=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:uid,exp,aud:'authenticated',role:'authenticated'})+'.qa-only';
const session={access_token:token,refresh_token:'fixture-only',expires_at:exp,expires_in:3600,token_type:'bearer',user};
const member={id:uid,user_id:uid,full_name:user.user_metadata.full_name,email:user.email,location:'Medellín, Colombia',
  signup_app:'oneevent',onboarding_complete:true,identity_kinds:{event_host:''},created_at:user.created_at};
const wait={timeout:10000};
const specs=[{width:320,lang:'en',theme:'light'},{width:320,lang:'co',theme:'dark'},
  {width:390,lang:'en',theme:'dark'},{width:390,lang:'co',theme:'light'}];

async function mock(context,origin,r){
  await context.routeWebSocket('**/*',socket=>socket.close());
  await context.route('**/*',async route=>{
    const q=route.request(),u=new URL(q.url()),method=q.method(),endpoint=u.pathname;
    if(u.origin===origin&&['GET','HEAD'].includes(method))return route.continue();
    const deny=()=>{r.blocked.push({method,host:u.hostname,endpoint});return route.abort('blockedbyclient');};
    if(!/^(?:auth\.oneworldlabs\.ai|[a-z0-9]+\.supabase\.co)$/.test(u.hostname))return deny();
    const headers={'access-control-allow-origin':origin,'access-control-allow-headers':q.headers()['access-control-request-headers']??'*',
      'access-control-allow-methods':'GET,HEAD,POST,OPTIONS','content-range':'0-0/*'};
    if(method==='OPTIONS')return route.fulfill({status:204,headers});
    const reply=value=>route.fulfill({status:200,headers,json:value});
    if(endpoint==='/auth/v1/user'&&method==='GET')return reply(user);
    if(endpoint==='/auth/v1/token'&&method==='POST')return reply(session);
    if(/^\/functions\/v1\/(?:track-oneworld|profile-hints|stripe-connect-status)/.test(endpoint))return reply({ok:true});
    if(!endpoint.startsWith('/rest/v1/'))return deny();
    const table=endpoint.slice(9);
    if(table==='rpc/my_onboarding_status')return reply({is_required:false,is_complete:true,full_name:member.full_name,location:member.location});
    if(['rpc/claim_product','rpc/set_primary_product','rpc/record_entry_context'].includes(table))return reply(null);
    if(table==='rpc/my_contact')return reply({phone:'+12025550100',sms_optin:false});
    if(['rpc/get_my_account_settings','rpc/my_private_profile'].includes(table))return reply(member);
    if(table.startsWith('rpc/'))return /publish|register|checkout|send|order|create_event|save_event/i.test(table)?deny():reply(/count/.test(table)?0:[]);
    if(!['GET','HEAD'].includes(method))return deny();
    const rows=['profiles','one_world_profiles','public_profiles'].includes(table)?[member]
      :table==='member_identities'?[{identity:'event_host'}]:[];
    return reply((q.headers().accept??'').includes('vnd.pgrst.object')?rows[0]??null:rows);
  });
}

const metric=(p,group)=>group.evaluate(e=>{
  const rect=x=>{if(!x)return null;const b=x.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100);};
  const am=[...e.querySelectorAll('button')].find(x=>x.textContent==='AM');
  const pm=[...e.querySelectorAll('button')].find(x=>x.textContent==='PM');
  const outer=am.parentElement,outline=outer.querySelector('[data-ow=ampm-outline]');
  const o=outline?getComputedStyle(outline):null;
  return {y:scrollY,x:scrollX,vv:visualViewport?.offsetTop,viewport:innerWidth,group:rect(e),bounds:rect(outer),outline:rect(outline),
    left:outer.scrollLeft,client:outer.clientWidth,scroll:outer.scrollWidth,am:rect(am),pm:rect(pm),
    active:[am,pm].find(x=>x.classList.contains('evt-chip-active'))?.textContent??null,
    border:o?{color:o.borderTopColor,width:o.borderTopWidth,style:o.borderTopStyle,pointer:o.pointerEvents}:null,
    documentWidth:document.scrollingElement.scrollWidth,focused:document.activeElement?.textContent?.trim().slice(0,45)};
});
const scrollEqual=(a,b)=>Math.abs(a.y-b.y)<=1&&Math.abs(a.vv-b.vv)<=1&&a.x===b.x;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

async function run(browser,label,spec){
  const pin=variants[label], id=[label,spec.lang,spec.width,spec.theme].join('-');
  let server={};
  server.origin=pin.origin;
  const r={id,label,spec,pin,checks:[],blocked:[],errors:[],screens:{},metrics:{}};
  const check=(name,pass,detail)=>r.checks.push({name,pass:!!pass,detail});
  const ctx=await browser.newContext({locale:spec.lang==='en'?'en-US':'es-CO',viewport:{width:spec.width,height:750},deviceScaleFactor:1,
    isMobile:true,hasTouch:true,reducedMotion:'reduce',colorScheme:spec.theme,serviceWorkers:'block'});
  const l=(a,b)=>spec.lang==='en'?a:b;
  await ctx.addInitScript(({session,lang,theme})=>{
    localStorage.setItem('oneworld-lang',lang);localStorage.setItem('ow-lang',lang);
    localStorage.setItem('oneworld-theme',theme);localStorage.setItem('oneworld-theme-chosen','1');
    localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',JSON.stringify(session));localStorage.setItem('ow.opener.v52.seen','1');
    localStorage.setItem('ow.setup.'+session.user.id,'1');localStorage.setItem('ow.notif-nudge.last',String(Date.now()));
  },{session,lang:spec.lang,theme:spec.theme});
  await mock(ctx,server.origin,r);
  const page=await ctx.newPage();
  page.on('pageerror',e=>r.errors.push(e.message));
  const module=page.waitForResponse(x=>new URL(x.url()).pathname==='/'+pin.file&&new URL(x.url()).origin===server.origin,wait);
  module.catch(()=>{});
  const shot=async(name)=>{const f=id+'-'+name+'.png';await page.screenshot({path:path.join(__dirname,f),animations:'disabled'});r.screens[name]=f;};
  let phase='route';
  try{
    const doc=await page.goto(server.origin+'/events/events?create=1',{waitUntil:'domcontentloaded'});
    await page.locator('.ow-follow-chrome.sticky:visible').first().waitFor(wait);
    const res=await module;
    r.asset={status:res.status(),revision:res.headers()['x-qa-candidate'],blob:res.headers()['x-qa-blob'],
      sha:createHash('sha256').update(await res.body()).digest('hex'),docStatus:doc.status()};
    check('Exact MyEvents entry chunk and normal Create Event route',r.asset.sha===pin.sha&&r.asset.status===200&&doc.ok(),r.asset);
    check('Localized Create Event plus requested width and theme',await page.evaluate(({lang,width,theme})=>
      innerWidth===width&&document.documentElement.classList.contains('dark')===(theme==='dark')&&
      (document.querySelector('.ow-follow-chrome.sticky')?.innerText??'').toLowerCase().includes(lang==='en'?'create event':'crear evento'),spec));

    phase='time group and touch';
    const am=page.getByRole('button',{name:'AM',exact:true}).first(),pm=page.getByRole('button',{name:'PM',exact:true}).first();
    await am.waitFor(wait);
    const group=am.locator('xpath=../../..'), controls=group.getByRole('button').filter({hasNotText:/^(AM|PM)$/});
    await group.scrollIntoViewIfNeeded();
    await am.tap(wait);
    await page.waitForTimeout(120);
    const before=r.metrics.am=await metric(page,group);
    const groupText=await group.innerText();
    check('Localized start time has hour, minute and reachable AM/PM',await controls.count()===2&&
      new RegExp(l('Start Time','Hora de inicio'),'i').test(groupText)&&before.active==='AM',groupText);
    await shot('am');
    const tapLeft=Math.max(before.bounds[0],before.pm[0]);
    const tapRight=Math.min(before.bounds[0]+before.bounds[2],before.pm[0]+before.pm[2]);
    const tapPoint=[Math.round((tapLeft+tapRight)/2),Math.round(before.pm[1]+before.pm[3]/2)];
    const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.textContent,tapPoint);
    await page.touchscreen.tap(...tapPoint);
    await page.waitForTimeout(120);
    const after=r.metrics.pm=await metric(page,group);
    check('Trusted coordinate touch on the visible PM segment changes selection without page or visual viewport shift',
      hit==='PM'&&after.active==='PM'&&scrollEqual(before,after),{before,after,tapPoint,hit});
    check('Both 46px AM/PM options fit without horizontally scrolling at target width',
      [before,after].every(a=>a.am[2]>=45.9&&a.pm[2]>=45.9&&a.client>=a.scroll&&a.left===0&&a.documentWidth<=a.viewport+1),{before,after});
    if(label==='candidate')check('AM and PM share one outline with identical dimensions, border and inert hit testing',
      !!before.outline&&equal(before.outline,after.outline)&&equal(before.border,after.border)&&before.border.width==='1px'
      &&before.border.style==='solid'&&before.border.pointer==='none',{before,after});
    for(const [name,button] of [['PM',pm],['AM',am]]){
      await button.focus();
      const keyboardBefore=await metric(page,group);
      await page.keyboard.press('Space');
      const keyboardAfter=await metric(page,group);
      check('Keyboard Space selects '+name+' without losing focus or shifting the page',keyboardAfter.active===name&&keyboardAfter.focused===name
        &&scrollEqual(keyboardBefore,keyboardAfter),{keyboardBefore,keyboardAfter});
    }
    await pm.tap(wait);
    await shot('pm');

    phase='hour minute touch and keyboard';
    const [hour,minute]=[controls.first(),controls.nth(1)];
    const menus=page.locator('body > div.fixed[class~="z-[130]"] > .glass-modal');
    const hourMenu=menus.filter({has:page.getByRole('button',{name:/^12(?:\s*✓)?$/})});
    const minuteMenu=menus.filter({has:page.getByRole('button',{name:/^45(?:\s*✓)?$/})});

    const vis=async(menu)=>menu.evaluate(x=>{const a=document.activeElement;if(!a||!x.contains(a))return {inside:false,tag:a&&a.tagName};const pr=x.getBoundingClientRect(),ar=a.getBoundingClientRect();return {inside:true,txt:a.textContent.trim(),inPanel:ar.top>=pr.top-1&&ar.bottom<=pr.bottom+1,inViewport:ar.top>=0&&ar.bottom<=innerHeight,panelBottom:Math.round(pr.bottom),optTop:Math.round(ar.top),optBottom:Math.round(ar.bottom),scrollTop:x.scrollTop,vh:innerHeight}});
    const suite=async(menu,name,n)=>{
      const first=await vis(menu);
      check(name+' opening focus option fully visible in panel and viewport',first.inside&&first.inPanel&&first.inViewport,first);
      let bad=[];
      for(let i=0;i<n;i++){await page.keyboard.press('ArrowDown');const v=await vis(menu);if(!(v.inside&&v.inPanel&&v.inViewport))bad.push(v);}
      check(name+' ArrowDown through every option keeps focus visible in panel and viewport (incl. wrap)',bad.length===0,bad.slice(0,2));
      bad=[];
      for(let i=0;i<n;i++){await page.keyboard.press('ArrowUp');const v=await vis(menu);if(!(v.inside&&v.inPanel&&v.inViewport))bad.push(v);}
      check(name+' ArrowUp through every option keeps focus visible',bad.length===0,bad.slice(0,2));
      // go to last option, Tab
      for(let i=0;i<n+1;i++){const v=await vis(menu);if(v.inside&&v.txt.replace('✓','').trim()===(n===12?'11':'45'))break;await page.keyboard.press('ArrowDown');}
      const last=await vis(menu);
      await page.keyboard.press('Tab');
      const t1=await vis(menu);
      check(name+' Tab from last option stays inside open picker and visible',t1.inside&&t1.inPanel&&t1.inViewport,{last,t1});
      await page.keyboard.press('Shift+Tab');
      const t2=await vis(menu);
      check(name+' Shift+Tab from first option stays inside picker',t2.inside,{t2});
      await page.keyboard.press('Shift+Tab');
      const t3=await vis(menu);
      check(name+' Shift+Tab wraps within picker and visible',t3.inside&&t3.inPanel&&t3.inViewport,{t3});
      const open=await menu.isVisible();check(name+' picker still open after Tab cycling',open);
    };
    await hour.focus();
    const preHour=await metric(page,group);
    await page.keyboard.press('Enter');
    await hourMenu.waitFor(wait);
    check('Keyboard Enter opens hour picker with 12 interactive options',await hourMenu.getByRole('button').count()===12);
    const hourFocus=await hourMenu.evaluate(x=>({inside:x.contains(document.activeElement),active:document.activeElement?.textContent?.trim().slice(0,70)}));
    check('Hour picker transfers focus into the open options',hourFocus.inside,hourFocus);
    await suite(hourMenu,'Hour',12);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const postHour=await metric(page,group);
    const stillHour=await hourMenu.isVisible();
    check('Escape closes hour picker and returns focus without scroll shift',!stillHour&&await hour.evaluate(x=>x===document.activeElement)
      &&scrollEqual(preHour,postHour),{stillHour,preHour,postHour});
    if(!stillHour){await hour.press('Enter');await hourMenu.waitFor(wait);}
    await hourMenu.getByRole('button',{name:/^12(?:\s*✓)?$/}).tap(wait);
    await hourMenu.waitFor({state:'hidden',...wait});
    await page.waitForTimeout(530);
    check('Hour actual option change updates form while retaining PM',(await hour.locator('span').first().innerText()).trim()==='12'&&(await metric(page,group)).active==='PM');
    await minute.focus();
    const preMinute=await metric(page,group);
    await page.keyboard.press('Enter');
    await minuteMenu.waitFor(wait);
    await suite(minuteMenu,'Minute',4);
    const minutes=(await minuteMenu.getByRole('button').allTextContents()).map(s=>s.replace('✓','').trim());
    check('Minute picker offers the expected 15-minute increments',equal(minutes,['00','15','30','45']),minutes);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const postMinute=await metric(page,group);
    const stillMinute=await minuteMenu.isVisible();
    check('Escape closes minute picker and returns focus without changing page position',!stillMinute
      &&await minute.evaluate(x=>x===document.activeElement)&&scrollEqual(preMinute,postMinute),{stillMinute,preMinute,postMinute});
    if(!stillMinute){await minute.press('Enter');await minuteMenu.waitFor(wait);}
    await minuteMenu.getByRole('button',{name:/^30(?:\s*✓)?$/}).tap(wait);
    await minuteMenu.waitFor({state:'hidden',...wait});
    await page.waitForTimeout(530);
    await am.tap(wait);
    check('12:30 AM remains selectable after independent hour and minute changes',(await hour.locator('span').first().innerText()).trim()==='12'
      && (await minute.locator('span').first().innerText()).trim()==='30'&&(await metric(page,group)).active==='AM');
    await shot('selected-time');

    phase='start date';
    const dateLabel=page.locator('label').filter({hasText:new RegExp(l('Start Date','Fecha de inicio'),'i')}).first();
    const date=dateLabel.locator('xpath=..').getByRole('button').first();
    const beforeDate=await date.innerText(wait);
    await date.tap(wait);
    const day=page.getByRole('button',{name:'20',exact:true}).first();
    await day.waitFor(wait);
    check('Adjacent start date opens real calendar without changing chosen time',(await metric(page,group)).active==='AM'
      && (await minute.locator('span').first().innerText()).trim()==='30');
    await day.tap(wait);
    await day.waitFor({state:'hidden',...wait});
    check('Calendar day selection returns to form and changes displayed start date',(await date.innerText(wait))!==beforeDate);
    await shot('selected-date');
  }catch(error){
    check('Journey completes',false,{phase,error:String(error.stack??error),url:page.url()});
    try{await shot('stopped');}catch{}
  }
  check('No product writes or live requests and no window exceptions',!r.blocked.some(x=>/publish|save_event|create_event|send/.test(x.endpoint))&&!r.errors.length,r.errors);
  await fs.writeFile(path.join(__dirname,id+'.json'),JSON.stringify(r,null,2));
  await ctx.close();
  console.log(id,r.checks.filter(x=>x.pass).length+'/'+r.checks.length,r.checks.filter(x=>!x.pass).map(x=>x.name));
  return r;
}

(async()=>{
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']});
  try{
    const labels=process.argv.includes('--candidate')?['candidate']:process.argv.includes('--parent')?['parent']:Object.keys(variants);
    const results=await Promise.all(labels.flatMap(label=>specs.map(spec=>run(browser,label,spec))));
    const cases=results.map(({id,label,checks,screens,metrics})=>({id,label,passed:checks.filter(x=>x.pass).length,total:checks.length,misses:checks.filter(x=>!x.pass),screens,file:id+'.json',metrics}));
    const counts=Object.fromEntries(labels.map(label=>[label,{passed:cases.filter(x=>x.label===label).reduce((n,x)=>n+x.passed,0),total:cases.filter(x=>x.label===label).reduce((n,x)=>n+x.total,0)}]));
    await fs.writeFile(path.join(__dirname,'summary4'+(labels.length===1?'-'+labels[0]:'')+'.json'),JSON.stringify({variants,counts,cases},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
