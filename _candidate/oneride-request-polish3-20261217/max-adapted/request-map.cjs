const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('/opt/npm-tools/node_modules/playwright');

const revision='4f8c20adbf0e60af448654ade355895a877c595a';
const tree='31dfbfbc514c052e59f9295a8f1d10da6901254d';
const build='20261217060000-requestpolish2';
const assets={'Request-y3Bp8fjL.js':'cb7069f1f8cb29a5f75220f573293d2c71f2f940cc7eb212969e0fa2a1e0ce76','PlacesAny-OWloc1Ab.js':'859953e594b6a10d24fcd9a39e7d62d7b5d5691b6208cd72f4b023abb9eccfce','PriceStepper-3i8ksXpa.js':'de2f24b17a5a49b49854305c5915c7559cae30b0d348051f60f9f8c81ca4c39f','index-WguBc3sX.js':'31fb129b484efcf055638090dd8d507cc64ab1ae4792aa5dee3c87e6f51efd36','index-DpAwH6VP.js':'aa5fa8a666627a9f4841a800c4c9b3912df6d14fcc898c736755c1db14be013e'};
const uid='9a000000-0000-4000-8000-000000000001',driver='9a000000-0000-4000-8000-000000000002';
const stamp='2026-01-01T00:00:00Z';
const labels={pickup:'Synthetic Pickup Street 12',stop:'Synthetic Stop Avenue 13',destination:'Synthetic Destination Plaza 14',newDestination:'Synthetic New Destination 15'};
const specs=[
 {lang:'en',width:320,height:568,theme:'light'},
 {lang:'co',width:390,height:844,theme:'dark'},
 {lang:'en',width:390,height:844,theme:'dark'},
 {lang:'co',width:320,height:568,theme:'light'},
];
const wait={timeout:13000};
const visible=locator=>locator.waitFor({state:'visible',...wait});
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const b64=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const sha=b=>createHash('sha256').update(b).digest('hex');
const check=(r,name,pass,detail)=>r.checks.push({name,pass:!!pass,detail});

async function fixture(browser,origin,spec,r){
 const exp=Math.floor(Date.now()/1000)+3600;
 const user={id:uid,email:'rider@example.invalid',aud:'authenticated',role:'authenticated',created_at:stamp,email_confirmed_at:stamp,app_metadata:{provider:'email'},user_metadata:{full_name:'Synthetic Rider'}};
 const token=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:uid,aud:'authenticated',exp})+'.loopback';
 const session={user,access_token:token,refresh_token:'local-only',token_type:'bearer',expires_at:exp,expires_in:3600};
 const profile={id:uid,user_id:uid,full_name:'Synthetic Rider',display_name:'Synthetic Rider',signup_app:'oneride',onboarding_complete:true,profile_complete:true,completed_at:stamp};
 const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'es-CO',timezoneId:'America/Bogota',viewport:{width:spec.width,height:spec.height},hasTouch:true,isMobile:true,serviceWorkers:'block',colorScheme:spec.theme,reducedMotion:'reduce'});
 await context.routeWebSocket('**/*',socket=>socket.close());
 await context.addInitScript(({session,spec,labels})=>{
  localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',JSON.stringify(session));
  localStorage.setItem('oneworld-lang',spec.lang);localStorage.setItem('oneworld-theme',spec.theme);localStorage.setItem('oneworld-theme-chosen','1');
  localStorage.setItem('oneride-mode','rider');localStorage.setItem('ow.setup.'+session.user.id,'1');localStorage.setItem('ow.opener.v52.seen','1');
  localStorage.setItem('ow.notif-nudge.last',String(Date.now()));sessionStorage.setItem('ow.guest-nudge.closed','1');
  const test={routes:[],pending:[],maps:[],renders:[],geocoders:[],predict:[],rendererCreated:false};window.__requestMapQa=test;
  class DirectionsService {
   constructor(){this.metrics=!test.rendererCreated;test.rendererCreated=false;}
   async route(input){
    const metrics=this.metrics, changed=input.destination===labels.newDestination;
    test.routes.push({metrics,drivingOptions:!!input.drivingOptions,from:input.origin,to:input.destination,stops:(input.waypoints??[]).map(x=>x.location),travelMode:input.travelMode});
    if(metrics)await new Promise(resolve=>test.pending.push({destination:input.destination,resolve}));
    if(metrics&&spec.map==='zero')throw Object.assign(Error('ZERO_RESULTS'),{status:'ZERO_RESULTS'});
    if(metrics&&spec.map==='rejected'||!metrics&&spec.map==='draw-rejected')throw Error('Synthetic Directions unavailable');
    const layout=spec.map.startsWith('layout-');
    const leg={distance:{value:layout?8900:changed?11000:8000},duration:{value:layout?2100:1500}};
    if(!['no-traffic','layout-estimate'].includes(spec.map)&&metrics)leg.duration_in_traffic={value:layout?2100:changed?2460:1860};
    if(spec.map==='partial-traffic'&&metrics)return {routes:[{legs:[leg,{distance:{value:2000},duration:{value:360}}]}]};
    if(spec.map==='coincident-stop'&&metrics)return {routes:[{legs:[leg,{distance:{value:0},duration:{value:0},duration_in_traffic:{value:0}}]}]};
    if(spec.map==='complete-multi'&&metrics)return {routes:[{legs:[leg,{distance:{value:2000},duration:{value:360},duration_in_traffic:{value:420}}]}]};
    return {routes:[{legs:[leg]}]};
   }
  }
  class Geocoder {
   geocode(query,callback){
    test.geocoders.push(query.address??'fixture place');
    const byAddress={[labels.pickup]:[6.2,-75.5],[labels.stop]:[6.22,-75.52],[labels.destination]:[6.24,-75.54],[labels.newDestination]:[6.26,-75.56]};
    const [lat,lng]=byAddress[query.address]??[6.2,-75.5];
    const result={address_components:[{short_name:'CO',types:['country','political']}],types:['street_address'],geometry:{location:{lat:()=>lat,lng:()=>lng},location_type:'ROOFTOP'}};
    callback?.([result],'OK');return Promise.resolve({results:[result]});
   }
  }
  class AutocompleteService {
   getPlacePredictions(query,callback){test.predict.push(query.input);callback?.([],'ZERO_RESULTS');return Promise.resolve({predictions:[]});}
  }
  class FakeMap {
   constructor(el,options){this.el=el;test.maps.push({cooperative:options.gestureHandling,bg:options.backgroundColor});}
  }
  class DirectionsRenderer {
   constructor(options){this.map=options.map;test.rendererCreated=true;}
   setDirections(data){test.renders.push({legs:data.routes[0].legs.length});this.map.el.dataset.fixtureDirections='loaded';}
  }
  window.google={maps:{Geocoder,DirectionsService,DirectionsRenderer,Map:FakeMap,TravelMode:{DRIVING:'DRIVING'},places:{AutocompleteService,AutocompleteSessionToken:class{}}}};
 },{session,spec,labels});
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url()),p=u.pathname,m=req.method();
  if(u.origin===origin&&['GET','HEAD'].includes(m))return route.continue();
  const deny=()=>{r.blocked.push({host:u.hostname,path:p,method:m});return route.abort('blockedbyclient');};
  if(!/^(?:auth\.oneworldlabs\.ai|[a-z0-9]+\.supabase\.co)$/.test(u.hostname))return deny();
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':req.headers()['access-control-request-headers']??'*','access-control-allow-methods':'GET,HEAD,POST,OPTIONS','content-range':'0-0/*'};
  if(m==='OPTIONS')return route.fulfill({status:204,headers});
  const json=data=>route.fulfill({status:200,headers,json:data});
  const rows=data=>json(req.headers().accept?.includes('vnd.pgrst.object')?data[0]??null:data);
  if(p==='/auth/v1/user'&&m==='GET')return json(user);
  if(p==='/auth/v1/token'&&m==='POST')return json(session);
  if(p==='/functions/v1/track-oneworld-event')return json({ok:true});
  if(p==='/functions/v1/ride-money'||p==='/functions/v1/wompi-pay')return req.postDataJSON()?.action==='config'?json({}):deny();
  if(!p.startsWith('/rest/v1/'))return deny();
  const table=p.slice('/rest/v1/'.length);
  if(table==='rpc/ride_driver_classes'||table==='ride_driver_presence')return json([]);
  if(table==='rpc/ride_public_drivers')return json([{driver_id:driver,full_name:'Synthetic Driver',is_active:true,year:2024,make:'Synthetic',model:'Vehicle',score:null}]);
  if(['rpc/get_my_account_settings','rpc/my_private_profile'].includes(table))return json(profile);
  if(table==='rpc/my_onboarding_status')return json({is_required:true,is_complete:true});
  if(['rpc/claim_product','rpc/record_entry_context','rpc/set_primary_product'].includes(table))return json(null);
  if(table==='payment_methods'&&m==='GET')return rows(spec.map==='polish'?
    [{id:'9a000000-0000-4000-8000-000000000021',brand:'Visa',last4:'4242',method_type:'card',is_primary:true}]:[]);
  if(table==='rpc/ride_request_create'&&spec.map==='polish'&&m==='POST'){
    r.submits.push(req.postDataJSON());return route.fulfill({status:409,headers,json:{code:'QA_ONLY',message:'Synthetic submit stopped by the local fixture'}});
  }
  if(table.startsWith('rpc/ride_')||!['GET','HEAD'].includes(m)&&/send|payment/.test(table))return deny();
  if(table.startsWith('rpc/'))return json(/count/.test(table)?0:/is_/.test(table)?false:[]);
  if(!['GET','HEAD'].includes(m))return deny();
  if(['profiles','one_world_profiles','public_profiles'].includes(table))return rows([profile]);
  return rows([]);
 });
 const page=await context.newPage();
 page.on('pageerror',err=>r.errors.push(err.message));
 page.on('popup',popup=>{r.popups++;void popup.close();});
 page.on('response',response=>{const u=new URL(response.url()),f=u.pathname.slice(1);if(u.origin===origin&&assets[f]&&!r.assets[f])r.assets[f]=response.body().then(body=>({sha256:sha(body),status:response.status(),revision:response.headers()['x-qa-candidate']})).catch(()=>null);});
 return {context,page};
}

async function run(browser,origin,spec){
 const id=[spec.map,spec.lang,spec.width,spec.theme].join('-');
 const r={id,spec,checks:[],assets:{},blocked:[],errors:[],popups:0,screens:{},submits:[]};
 const {context,page}=await fixture(browser,origin,spec,r);
 const word=(a,b)=>spec.lang==='en'?a:b;
 const pickup=page.locator('#ride-pickup'),dropoff=page.locator('#ride-dropoff');
 const routeMap=page.locator('[aria-label="'+word('Route map','Mapa de la ruta')+'"]');
 const maps=page.getByRole('link',{name:'Google Maps',exact:true}),
   waze=page.getByRole('link',{name:'Waze',exact:true});
 const estimate=page.locator('[data-ow="route-est"]'),traffic=page.locator('[data-ow="route-traffic"]'),price=page.locator('[data-ow="route-price"]');
 const finding=page.getByText(word('Finding the route…','Buscando la ruta…'),{exact:true});
 const failure=page.getByText(word("We couldn't map this route. Check it in Maps or Waze.",'No pudimos trazar esta ruta. Revísela en Maps o Waze.'),{exact:true});
 const returnLabel=page.getByText(word('Is there a return trip?','¿Hay viaje de regreso?'),{exact:true});
 const watch=()=>page.evaluate(()=>{const x=window.__requestMapQa;return {routes:x.routes,pending:x.pending.map(item=>item.destination),maps:x.maps,renders:x.renders,geocoders:x.geocoders,predict:x.predict};});
 const hold=destination=>page.waitForFunction(value=>window.__requestMapQa.pending.some(item=>item.destination===value),destination,wait);
 const release=destination=>page.evaluate(to=>{
  const waits=window.__requestMapQa.pending;
  for(let i=waits.length-1;i>=0;i--)if(!to||waits[i].destination===to)waits.splice(i,1)[0].resolve();
 },destination??null);
 const focus=locator=>locator.evaluate(element=>document.activeElement===element);
 const captured=locator=>locator.count().then(count=>count?locator.innerText():null);
 const shown=async()=>({estimate:await captured(estimate),traffic:await captured(traffic),price:await captured(price),
  minutes:await page.getByText(/^\d+ min$/, {exact:true}).allTextContents()});
 const shot=async label=>{const f=id+'-'+label+'.png';await page.screenshot({path:path.join(__dirname,f),animations:'disabled',...wait});r.screens[label]=f;};
 const hasEstimateCopy=value=>value.includes(word('estimate · live traffic unavailable','estimado · sin tráfico en vivo'));
 const hasPriceCopy=value=>value?.includes(word('Price · estimate','Precio · estimado'));
 let phase='boot Request';
 try{
  const doc=await page.goto(origin+'/rides/request?to='+driver,{waitUntil:'domcontentloaded',timeout:22000});
  await pickup.waitFor({state:'visible',timeout:30000});
  await dropoff.waitFor({state:'visible',timeout:30000});
  const confirmed=await Promise.all(Object.keys(assets).map(async file=>{const response=await r.assets[file];return response?.sha256===assets[file]&&response.status===200;}));
  check(r,'Exact Request polish candidate host, shim, Request, RouteCard and Places wrapper loaded',doc.ok()&&confirmed.every(Boolean));
  check(r,'Empty form has no route preview or displayed route price',!await maps.count()&&!await price.count());
  phase='ordinary route input';
  await pickup.tap(wait);
  check(r,'A trusted mobile pickup tap focuses the real combobox',await focus(pickup)&&await pickup.getAttribute('role')==='combobox');
  await pickup.fill(labels.pickup);
  await page.getByRole('button',{name:word('Add a stop','Agregar parada'),exact:true}).tap(wait);
  const stop=page.getByRole('combobox').nth(1);
  await visible(stop);await stop.fill(labels.stop);
  await dropoff.tap(wait);
  await dropoff.fill(labels.destination);
  await hold(labels.destination);
  const started=Date.now();
  await visible(finding);await visible(maps);await visible(waze);
  check(r,'While Directions is held, the localized finding state has no price or minutes',await finding.isVisible()&&!await price.count()&&(await shown()).minutes.length===0);
  r.order=await returnLabel.evaluate(element=>{const drop=document.querySelector('#ride-dropoff'),card=document.querySelector('a[href*="google.com/maps/dir"]')?.closest('section');
   const rect=card.getBoundingClientRect();return {dropoffBeforePreview:drop.getBoundingClientRect().bottom<=rect.top,previewBeforeReturn:rect.bottom<=element.getBoundingClientRect().top};});
  check(r,'Mobile preview is visibly between Drop-off and Return',Object.values(r.order).every(Boolean),r.order);
  const url=new URL(await maps.getAttribute('href'));
  check(r,'Google Maps link preserves all three entered addresses without opening the provider',
   url.hostname==='www.google.com'&&url.searchParams.get('origin')===labels.pickup&&url.searchParams.get('destination')===labels.destination&&url.searchParams.get('waypoints')===labels.stop);
  phase='Directions outcome';
  if(spec.map==='edit'){
   await dropoff.fill(labels.newDestination);
   await hold(labels.newDestination);
   await visible(finding);
   check(r,'Editing during the original lookup uses current destination while neither response has resolved',
    !await estimate.count()&&!await traffic.count()&&!await price.count()&&new URL(await maps.getAttribute('href')).searchParams.get('destination')===labels.newDestination);
   await release(labels.newDestination);
   await visible(traffic);
   await visible(price);
   await visible(page.locator('[data-fixture-directions="loaded"]'));
   const afterNew=await shown();
   check(r,'New route renders traffic duration and one price from the active address',
    afterNew.minutes.includes('41 min')&&!afterNew.minutes.includes('31 min')&&!!afterNew.price);
   await release(labels.destination);
   await page.waitForFunction(()=>window.__requestMapQa.pending.length===0,null,wait);
   await page.waitForTimeout(200);
   const afterOld=await shown();
   check(r,'Late previous route cannot overwrite the newer preview or fare',equal(afterNew,afterOld)&&await dropoff.inputValue()===labels.newDestination,
    {afterNew,afterOld});
   const drawing=(await watch()).routes.filter(row=>!row.metrics);
   check(r,'Map is drawn only for the newer destination',drawing.length>0&&drawing.every(row=>row.to===labels.newDestination&&equal(row.stops,[labels.stop])));
  }else if(spec.map==='slow'||spec.map==='rejected'){
   if(spec.map==='rejected')await release(labels.destination);
   await visible(estimate);
   await visible(price);
   const fallback=await shown();
   r.fallbackBeforeLive=fallback;
   check(r,'Unanswered or failed Directions shows an explicit localized estimate and estimated price',
    hasEstimateCopy(fallback.estimate??'')&&hasPriceCopy(fallback.price)&&!fallback.traffic&&fallback.minutes.length===1,
    fallback);
   check(r,'Geocoded fallback uses the entered pickup, stop and drop-off and leaves alternate links',
    await page.evaluate(addresses=>addresses.every(label=>window.__requestMapQa.geocoders.includes(label)),
      [labels.pickup,labels.stop,labels.destination])&&await maps.isVisible()&&await waze.isVisible());
   if(spec.map==='slow'){
    check(r,'Slow fallback appears only after about eight seconds with the real lookup still in flight',Date.now()-started>=7500&&(await watch()).pending.includes(labels.destination));
    await release(labels.destination);
    await visible(traffic);
    await visible(price);
    const live=await shown();
    check(r,'Eventually returned traffic replaces the estimate with the live duration and price label',
     live.minutes.includes('31 min')&&!!live.price&&!hasPriceCopy(live.price)&&!live.estimate,live);
   }
  }else if(spec.map==='zero'){
   await release(labels.destination);
   await visible(failure);
   const noRoute=await shown(),trace=await watch();
   check(r,'ZERO_RESULTS never produces a route distance, estimated time, draw or route price',
    !noRoute.estimate&&!noRoute.traffic&&!noRoute.price&&!noRoute.minutes.length&&!await routeMap.count()&&!trace.routes.some(row=>!row.metrics),noRoute);
   check(r,'ZERO_RESULTS retains a localized explanation and both external navigation options',await failure.isVisible()&&await maps.isVisible()&&await waze.isVisible());
  }else{
   await release(labels.destination);
   await page.waitForFunction(()=>!!document.querySelector('[data-ow="route-est"],[data-ow="route-traffic"]'),null,wait);
   await visible(price);
   const current=await shown();
   r.routeData=current;
   if(['no-traffic','partial-traffic','coincident-stop','layout-estimate'].includes(spec.map)){
    const expectedMinutes={'no-traffic':'25 min','partial-traffic':'37 min','coincident-stop':'31 min','layout-estimate':'35 min'}[spec.map];
    check(r,'Ordinary provider duration is retained when live traffic is incomplete',current.minutes.includes(expectedMinutes)&&!!current.price,current);
    check(r,'Absent or partial traffic must not be sold as live traffic or unlabeled price',
     !current.traffic&&hasEstimateCopy(current.estimate??'')&&hasPriceCopy(current.price),current);
   }else{
    check(r,'A complete live traffic response uses the traffic duration and has a live label',
     current.minutes.includes(spec.map==='layout-live'?'35 min':spec.map==='complete-multi'?'38 min':'31 min')&&
       current.traffic===word('with traffic at pickup','con el tráfico de la hora')&&!!current.price&&!hasPriceCopy(current.price),current);
    if(spec.map==='draw-rejected'){
     const fallback=page.locator('[data-ow="route-map-fallback"]');
     await visible(fallback);
     check(r,'When route drawing fails, the measured fare remains and both navigation links remain',
      !await routeMap.count()&&await maps.isVisible()&&await waze.isVisible()&&await price.isVisible(),await fallback.innerText());
    }else{
     await visible(page.locator('[data-fixture-directions="loaded"]'));
     const data=await watch();
     check(r,'Rendered map uses cooperative touch and the typed route with its stop',
      data.renders.length===1&&data.maps.some(row=>row.cooperative==='cooperative')&&data.routes.some(row=>!row.metrics&&row.from===labels.pickup&&row.to===labels.destination&&equal(row.stops,[labels.stop])));
    }
   }
  }
  r.final=await shown();r.map=await watch();
  if(spec.map.startsWith('layout-')){
   const metrics=estimate.or(traffic).locator('..');
   r.metrics=await metrics.evaluate(node=>{
    const line=node.getBoundingClientRect(),children=[...node.children];
    const duration=children.find(element=>/^[\d ]+(?:min|h)$/.test(element.textContent.trim()));
    const spans=[children[0],duration].map(element=>{
     const range=document.createRange();range.selectNodeContents(element);
     const boxes=[...range.getClientRects()];
     return {copy:element.textContent,lineCount:new Set(boxes.map(box=>Math.round(box.top))).size,
       within:boxes.every(box=>box.left>=line.left-1&&box.right<=line.right+1),whiteSpace:getComputedStyle(element).whiteSpace};
    });
    const label=children.at(-1).getBoundingClientRect();
    const route=node.closest('section'),card=route.getBoundingClientRect();
    return {spans,width:node.clientWidth,scroll:node.scrollWidth,cardLeft:card.left,cardRight:card.right,viewport:innerWidth,
     flexWrap:getComputedStyle(node).flexWrap,labelFits:label.left>=line.left-1&&label.right<=line.right+1};
   });
   check(r,'Distance and duration each render their number and unit on a single contained line',
    r.metrics.spans[0].copy===word('8.9 km','8,9 km')&&r.metrics.spans[1].copy==='35 min'&&
    r.metrics.spans.every(span=>span.lineCount===1&&span.within),r.metrics);
   check(r,'Localized traffic and estimate labels can wrap without route-card or metrics overflow',
    r.metrics.width>=r.metrics.scroll-1&&r.metrics.cardLeft>=0&&r.metrics.cardRight<=r.metrics.viewport&&r.metrics.labelFits,r.metrics);
   const file=id+'-metrics.png';
   await metrics.locator('..').screenshot({path:path.join(__dirname,file),animations:'disabled',...wait});
   r.screens.metrics=file;
  }
  if(spec.map==='polish'){
   phase='polished preview';
   const buttons=page.locator('[data-ow="route-unit-toggle"]');
   const km=buttons.getByRole('button',{name:'km',exact:true}),mi=buttons.getByRole('button',{name:'mi',exact:true});
   await km.tap(wait);
   const distance=()=>buttons.locator('..').locator(':scope > span').first().innerText();
   const before=await distance();
   await mi.tap(wait);
   const after=await distance();
   check(r,'Distance unit toggle converts the display and remembers the selected unit',
    before.endsWith(' km')&&after.endsWith(' mi')&&await mi.getAttribute('aria-pressed')==='true'&&
    await page.evaluate(()=>localStorage.getItem('ow_dist_unit'))==='mi',{before,after});
   const mapBox=await routeMap.evaluate(el=>({border:getComputedStyle(el).borderTopWidth,style:getComputedStyle(el).borderTopStyle}));
   const cards=await maps.evaluate(el=>{
    const waze=document.querySelector('[data-ow="route-waze"]');
    const price=document.querySelector('[data-ow="route-price"]');
    return {above:Math.max(el.getBoundingClientRect().bottom,waze.getBoundingClientRect().bottom)<=price.getBoundingClientRect().top,
      icons:[...el.querySelectorAll('img'),...waze.querySelectorAll('img')].map(image=>image.complete&&image.naturalWidth>0)};
   });
   check(r,'Localized map heading, two logo links and separate price are present',
    await page.getByText(word('Choose your map','Elija su mapa'),{exact:true}).isVisible()&&cards.above&&cards.icons.length===2&&cards.icons.every(Boolean),cards);
   check(r,'The drawn map has a one-pixel border',mapBox.border==='1px'&&mapBox.style==='solid',mapBox);
   phase='ride needs and safe submit';
   const luggage=page.locator('[data-ow="ride-need-luggage"]');
   const other=page.locator('[data-ow="ride-need-other"]');
   const otherText=page.locator('[data-ow="ride-need-other-text"]');
   if(spec.lang==='en')await luggage.check(wait);
   await other.check(wait);
   await otherText.fill('Room for a folding crate');
   check(r,'Other need shows its text field when selected',await other.isChecked()&&await otherText.isVisible());
   if(spec.lang!=='en'){
    await other.uncheck(wait);
    check(r,'Unselecting Other hides its field',!await otherText.count());
   }
   const note=page.locator('textarea').last();
   await note.fill('Synthetic rider note');
   const ask=page.getByText(/^(Ask for prices|Pedir precios)$/i).first();
   if(await ask.isVisible())await ask.tap(wait);
   const amount=page.locator('input[inputmode="decimal"]').last();
   if(await amount.isVisible())await amount.fill('120000');
   const meridiem=page.getByRole('button',{name:'PM',exact:true});
   await meridiem.scrollIntoViewIfNeeded(wait);
   const controls=()=>meridiem.evaluate(el=>({x:el.getBoundingClientRect().x,width:el.getBoundingClientRect().width,
     scroll:window.scrollY,parentWidth:el.parentElement.getBoundingClientRect().width,html:el.outerHTML.slice(0,600)}));
   const am=await controls();
   await meridiem.tap(wait);
   const pm=await controls();
   check(r,'AM/PM selection keeps the time control width and scroll position stable',
    am.width===pm.width&&am.parentWidth===pm.parentWidth&&Math.abs(am.scroll-pm.scroll)<10,{am,pm});
   const date=page.getByRole('button',{name:/\b20\d{2}\b/}).first();
   await date.scrollIntoViewIfNeeded(wait);
   const dateBefore=await date.innerText(),scrollBefore=await page.evaluate(()=>window.scrollY);
   await date.tap(wait);
   const calendar=page.getByRole('dialog',{name:word('Date','Fecha')});
   await visible(calendar);
   const alternative=calendar.locator('button:not([disabled]):not(.bg-brand)').filter({hasText:/^\d{1,2}$/}).last();
   await alternative.tap(wait);
   await calendar.waitFor({state:'hidden',...wait});
   const dateAfter=await date.innerText(),scrollAfter=await page.evaluate(()=>window.scrollY);
   check(r,'Selecting a different date closes the calendar without jumping the page',
    dateAfter!==dateBefore&&Math.abs(scrollAfter-scrollBefore)<10,{dateBefore,dateAfter,scrollBefore,scrollAfter});
   const submit=page.locator('[data-ow="ride-send"]');
   await submit.tap(wait);
   const proceed=page.locator('[data-ow="ride-confirm-send"]');
   if(await proceed.isVisible())await proceed.tap(wait);
   for(let i=0;i<24&&!r.submits.length;i++)await page.waitForTimeout(250);
   const sent=r.submits[0];
   check(r,'Ordinary Request submission carries the intended note and selected driver only',
    r.submits.length===1&&equal(sent?.p_driver_ids,[driver])&&sent.p_note===(spec.lang==='en'
      ? '[needs: luggage, other=Room for a folding crate]\nSynthetic rider note' : 'Synthetic rider note'),
    {request:sent,buttons:(await page.getByRole('button').allTextContents()).slice(-15),
     tail:(await page.locator('body').innerText()).slice(-850)});
  }
  const layout=await page.evaluate(({width,theme})=>{const root=document.documentElement,card=document.querySelector('a[href*="google.com/maps/dir"]')?.closest('section');
    return {window:innerWidth,scroll:root.scrollWidth,card:Math.round(card?.getBoundingClientRect().width),width,theme,dark:root.classList.contains('dark')};
  },spec);
  check(r,'Small localized layout stays within viewport in the selected theme',
   layout.window===spec.width&&layout.scroll<=spec.width+1&&layout.card<=spec.width&&layout.dark===(spec.theme==='dark'),layout);
  await maps.scrollIntoViewIfNeeded(wait);await shot('preview');
  check(r,'Preview did not open external navigation, create a ride, or throw browser errors',
   r.popups===0&&r.errors.length===0&&!r.blocked.some(row=>row.method!=='GET'&&row.path.includes('ride_request_create')));
 }catch(error){
  r.error={phase,message:error.message.replace(/\u001b\[[0-9;]+m/g,'').split('\n').slice(0,10).join('\n')};
  r.body=(await page.locator('body').innerText().catch(()=> '')).slice(0,1400);
  check(r,'Scenario completed',false,r.error);
  await shot('diagnostic').catch(()=>{});
 }finally{
  await release().catch(()=>{});
  r.map??=await watch().catch(()=>null);
  for(const f of Object.keys(r.assets))r.assets[f]=await r.assets[f];
  await context.close();
 }
 return r;
}

(async()=>{
 const startServer=async()=>({address:()=>({port:8099}),closeAllConnections(){},close(f){f()}});
 const repo='/tmp/rqn';
 const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:30000000});
    const local=await startServer(repo,revision);
 const origin='http://127.0.0.1:'+local.address().port;
 const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']});
 const label=process.argv[2]??'matrix';
 const modes=label.startsWith('matrix')?['success','edit','rejected','slow','zero','draw-rejected']:
  label.startsWith('labeling')?['no-traffic','partial-traffic']:label==='numeric'?['coincident-stop','complete-multi']:
  label.startsWith('layout')?['layout-live','layout-estimate']:[label];
 const results=[];
 try{
  for(const mode of modes){
   const selected=mode.startsWith('layout-')?[
    {lang:'co',width:320,height:568,theme:'light'},{lang:'co',width:320,height:568,theme:'dark'},
    {lang:'en',width:320,height:568,theme:'dark'}]:
    ['success','no-traffic','partial-traffic','polish'].includes(mode)?specs:specs.slice(0,2);
   results.push(...await Promise.all(selected.map(spec=>run(browser,origin,{...spec,map:mode}))));
  }
 }finally{await browser.close();local.closeAllConnections();await new Promise(resolve=>local.close(resolve));}
 const checks=results.flatMap(r=>r.checks),passed=checks.filter(c=>c.pass).length;
 await fs.writeFile(path.join(__dirname,label+'.json'),JSON.stringify({revision,tree,build,assets,passed,checked:checks.length,results},null,2)+'\n');
 console.log(JSON.stringify({passed,checked:checks.length,results:results.map(r=>({id:r.id,error:r.error,failed:r.checks.filter(c=>!c.pass).map(c=>c.name)}))}));
 if(passed!==checks.length)process.exitCode=1;
})().catch(error=>{console.error(error.message);process.exitCode=1;});
