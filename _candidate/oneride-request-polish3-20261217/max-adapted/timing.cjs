const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {chromium} = require('/opt/npm-tools/node_modules/playwright');

const revision = '4f8c20adbf0e60af448654ade355895a877c595a';
const assets = {'RideDetail-PBP4uAZe.js':'3c13f8b8065e1997a4de7d4f0b6a7b1dd7fddd41bb0461811696a40445f6587b','index-WguBc3sX.js':'31fb129b484efcf055638090dd8d507cc64ab1ae4792aa5dee3c87e6f51efd36','index-DpAwH6VP.js':'aa5fa8a666627a9f4841a800c4c9b3912df6d14fcc898c736755c1db14be013e'};
const rider = '6d000000-0000-4000-8000-000000000011';
const driver = '6d000000-0000-4000-8000-000000000012';
const rideId = '6d000000-0000-4000-8000-000000000021';
const tripPath = '/rides/r/'+rideId;
const locationUrl = 'https://maps.google.com/?q=12.345,67.89';
const stamp = '2026-01-01T00:00:00Z';
const wait = {timeout:16000};
const visible = loc => loc.waitFor({state:'visible',...wait});
const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const check = (r,name,pass,detail) => r.checks.push({name,pass:!!pass,detail});

function makeTrip(spec) {
 const status = ['arrived','on-way'].includes(spec.stage)?'booked':spec.stage;
 const open = status==='open', progressed = ['in_progress','completed'].includes(status);
 const started = ['arrived','in_progress','completed'].includes(spec.stage);
 const byPlace = spec.country.mode==='place'||spec.country.mode==='geocode';
 const pickup = {label:'Synthetic Pickup',...(spec.country.stored?{country:spec.country.stored,cs:byPlace?spec.country.mode:'market'}:{})};
 return {id:rideId,rider_id:rider,booked_driver_id:open?null:driver,pickup,dropoff:{label:'Synthetic Destination'},stops:[],note:'[needs: luggage, other=Room for a folding crate]\nSynthetic rider note',pickup_at:new Date(Date.now()+60*60000).toISOString(),price_mode:'offer',offer_amount:12500,currency:'COP',status,agreed_amount:open?null:12500,booked_at:open?null:stamp,created_at:stamp,updated_at:stamp,payment_rail:open?null:'wompi',payment_status:open?'none':'paid',paid_amount:open?null:12500,driver_on_way_at:(spec.stage==='on-way'||started)?stamp:null,driver_arrived_at:started?stamp:null,rider_started_at:progressed?stamp:null,started_at:progressed?stamp:null,completed_at:status==='completed'?stamp:null,completion_due_at:null,completion_held_at:null};
}

async function rig(browser,origin,spec,r) {
 const binary = v => Buffer.from(JSON.stringify(v)).toString('base64url');
 const uid = spec.role==='rider'?rider:driver;
 const user={id:uid,email:spec.role+'@example.invalid',aud:'authenticated',role:'authenticated',created_at:stamp,app_metadata:{provider:'email'},user_metadata:{full_name:'Synthetic '+spec.role}};
 const exp=Math.floor(Date.now()/1000)+3600;
 const token=binary({alg:'HS256',typ:'JWT'})+'.'+binary({sub:uid,aud:'authenticated',exp})+'.loopback';
 const session={user,access_token:token,refresh_token:'local-only',token_type:'bearer',expires_at:exp,expires_in:3600};
 const profile=id=>({id,user_id:id,full_name:id===rider?'Synthetic Rider':'Synthetic Driver',signup_app:'oneride',onboarding_complete:true,location:'Synthetic City'});
 const trip=makeTrip(spec), invitation={request_id:rideId,driver_id:driver,state:trip.status==='open'?'sent':'won'};
 const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'es-CO',timezoneId:'America/Bogota',viewport:{width:spec.width,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',colorScheme:spec.theme,reducedMotion:'reduce'});
 await context.routeWebSocket('**/*',socket=>socket.close());
 await context.addInitScript(({session,lang,role,theme,device,countries})=>{
  localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',JSON.stringify(session));
  localStorage.setItem('oneworld-lang',lang);localStorage.setItem('oneworld-theme',theme);localStorage.setItem('oneworld-theme-chosen','1');
  localStorage.setItem('oneride-mode',role);localStorage.setItem('ow.setup.'+session.user.id,'1');localStorage.setItem('ow.opener.v52.seen','1');
  localStorage.setItem('ow.notif-nudge.last',String(Date.now()));sessionStorage.setItem('ow.guest-nudge.closed','1');
  document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="tel:"]'))event.preventDefault();},true);
  const fixture={geo:[],shares:[],copies:[],geocodes:[],release:[],releaseShares:[],holdingShare:device==='double'};window.__emergencyFixture=fixture;
  fixture.shareBehavior=device==='cancel'?'cancel':device==='rejected'?'rejected':'ok';
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(resolve,reject,options){
   fixture.geo.push({timeout:options?.timeout,highAccuracy:options?.enableHighAccuracy});
   const deliver=()=>device==='denied'?reject({code:1,message:'Fixture permission denied'}):resolve({coords:{latitude:12.345,longitude:67.89}});
   if(device==='double')fixture.release.push(deliver);else setTimeout(deliver,30);
  }}});
  Object.defineProperty(navigator,'share',{configurable:true,value:device==='copy'?undefined:async data=>{
   fixture.shares.push(data);
   if(fixture.holdingShare)await new Promise(resolve=>fixture.releaseShares.push(resolve));
   if(fixture.shareBehavior==='cancel')throw new DOMException('Mocked share cancel','AbortError');
   if(fixture.shareBehavior==='rejected')throw new DOMException('Mocked share unavailable','NotAllowedError');
  }});
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async data=>{fixture.copies.push(data);}}});
  class Geocoder {
   async geocode({address}) {
    fixture.geocodes.push(address);
    return {results:countries.map(country=>({address_components:[{short_name:country,types:['country','political']}],formatted_address:'Synthetic pickup result',geometry:{location:{lat:()=>12.345,lng:()=>67.89},location_type:'APPROXIMATE'},types:['street_address']}))};
   }
  }
  class DirectionsService {async route(){throw Error('Synthetic directions unavailable');}}
  window.google={maps:{Geocoder,DirectionsService,TravelMode:{DRIVING:'DRIVING'},places:{}}};
 },{session,lang:spec.lang,role:spec.role,theme:spec.theme,device:spec.device,countries:spec.country.geo??[]});
 await context.route('**/*',async target=>{
  const req=target.request(),u=new URL(req.url()),endpoint=u.pathname,method=req.method();
  if(u.origin===origin&&['GET','HEAD'].includes(method))return target.continue();
  const deny=()=>{r.blocked.push({host:u.hostname,path:endpoint,method,...(/\/functions\/v1\/(wompi-pay|ride-money)$/.test(endpoint)?{action:req.postDataJSON()?.action??null}:{})});return target.abort();};
  if(!/^(?:auth\.oneworldlabs\.ai|[a-z0-9]+\.supabase\.co)$/.test(u.hostname))return deny();
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':req.headers()['access-control-request-headers']??'*','access-control-allow-methods':'GET,HEAD,POST,OPTIONS','content-range':'0-0/*'};
  if(method==='OPTIONS')return target.fulfill({status:204,headers});
  const json=(value,status=200)=>target.fulfill({status,headers,json:value});
  const rows=value=>json(req.headers().accept?.includes('vnd.pgrst.object')?value[0]??null:value);
  const authed=req.headers().authorization==='Bearer '+token;
  if(endpoint==='/auth/v1/user'&&method==='GET')return json(user);
  if(endpoint==='/auth/v1/token'&&method==='POST')return json(session);
  if(endpoint==='/functions/v1/track-oneworld-event')return json({ok:true});
  if(!endpoint.startsWith('/rest/v1/'))return deny();
  const entity=endpoint.slice('/rest/v1/'.length);
  if(entity==='ride_requests'&&method==='GET'){
   const matched=u.searchParams.get('id')?.includes(rideId)||u.searchParams.get('rider_id')?.includes(rider);
   if(matched)r.rideReads.push({authed,status:trip.status,arrived:!!r.shared.driver_arrived_at});
   return rows(authed&&matched?[{ ...trip, ...r.shared }]:[]);
  }
  if(entity==='ride_request_drivers'&&method==='GET')return rows(authed?[invitation]:[]);
  if(['rpc/get_my_account_settings','rpc/my_private_profile'].includes(entity))return json(profile(uid));
  if(entity==='rpc/my_onboarding_status')return json({is_required:true,is_complete:true});
  if(['rpc/claim_product','rpc/record_entry_context','rpc/set_primary_product'].includes(entity))return json(null);
  if(entity==='rpc/ride_booked_car')return json([{year:2024,make:'Toyota',model:'Corolla',colour:'Blue',plate:'SYN000'}]);

  if (entity === 'rpc/ride_mark' && method === 'POST' && uid === driver && authed) {
   const mark = req.postDataJSON();
   r.marks.push(mark);
   if (mark.p_request !== rideId) return json({ message: 'Fixture mismatch' }, 400);
   if (mark.p_step === 'on_the_way') r.shared.driver_on_way_at = new Date().toISOString();
   else if (mark.p_step === 'arrived') r.shared.driver_arrived_at = new Date().toISOString();
   else return json({ message: 'Unsupported synthetic mark' }, 400);
   return json('booked');
  }
  if(entity==='rpc/ride_driver_location_get')return json([]);
  if(entity.startsWith('rpc/ride_'))return deny();
  if(entity.startsWith('rpc/'))return json(/count/.test(entity)?0:/is_/.test(entity)?false:[]);
  if(!['GET','HEAD'].includes(method))return deny();
  if(['profiles','one_world_profiles','public_profiles'].includes(entity)){
   const filter=u.searchParams.get('id');return rows([profile(rider),profile(driver)].filter(p=>!filter||filter.includes(p.id)));
  }
  return rows([]);
 });
 const page=await context.newPage();
 page.on('pageerror',e=>r.errors.push(e.message));
 page.on('response',response=>{
  const u=new URL(response.url()),file=u.pathname.slice(1);
  if(u.origin===origin&&assets[file]&&!r.assets[file])r.assets[file]=response.body().then(body=>({sha256:hash(body),status:response.status(),revision:response.headers()['x-qa-candidate']})).catch(()=>null);
 });
 return {context,page};
}


const startServer=async()=>({address:()=>({port:8099}),closeAllConnections(){},close(f){f()}});
const repo='/tmp/rqn';
const specs = [
  { lang: 'en', width: 390, theme: 'light', start: 'On the way', arrive: 'Arrived', timing: 'Synthetic Driver left 0 min ago.' },
  { lang: 'co', width: 360, theme: 'dark', start: 'En camino', arrive: 'Llegué', timing: 'Synthetic Driver salió hace 0 min.' },
];

const report = { revision, cases: [] };
async function main() {
  const server = await startServer(repo, revision);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});
  try {
    for (const ui of specs) {
      const shared = { driver_on_way_at: null, driver_arrived_at: null };
      const result = role => ({ role, errors: [], blocked: [], assets: {}, rideReads: [], checks: [], shared, marks: [] });
      const driverResult = result('driver');
      const riderResult = result('rider');
      const run = { lang: ui.lang, roles: [driverResult, riderResult] };
      report.cases.push(run);
      const common = { ...ui, stage: 'booked', device: 'inactive', country: { stored: 'CO', mode: 'place' } };
      const d = await rig(browser, origin, { ...common, role: 'driver' }, driverResult);
      const r = await rig(browser, origin, { ...common, role: 'rider' }, riderResult);
      const quick = p => p.locator('[data-ow="ride-quick"]');
      const timeLine = p => quick(p).locator('p').filter({ hasText: /left \d+ min ago|salió hace \d+ min/ });
      const open = async p => {
        await p.goto(origin + tripPath, { waitUntil: 'domcontentloaded', ...wait });
        await visible(quick(p));
      };
      const recordPins = async result => {
        for (const name of Object.keys(assets)) result.assets[name] = await result.assets[name];
        check(result, 'Exact host, shim, and Ride Detail', Object.entries(assets).every(([name, digest]) => result.assets[name]?.sha256 === digest), result.assets);
      };
      try {
        await open(d.page);
        await recordPins(driverResult);
        const need = ui.lang === 'en' ? 'Luggage' : 'Equipaje';
        const note = async page => {
          const text = await page.locator('body').innerText();
          return text.includes(need) && text.includes('Room for a folding crate') &&
            text.includes('Synthetic rider note') && !text.includes('[needs:');
        };
        check(driverResult, 'Driver Ride Detail renders both localized needs and the ordinary note', await note(d.page));
        check(driverResult, 'No timing line before driver starts', await timeLine(d.page).count() === 0);
        await d.page.getByRole('button', { name: ui.start, exact: true }).tap(wait);
        await visible(timeLine(d.page));
        check(driverResult, 'On the way does not open live-location consent with sharing disabled',
          await d.page.locator('[data-ow="ride-share-no"]').count() === 0);
        const driverLine = await timeLine(d.page).innerText();
        check(driverResult, 'On the way sends the driver mark once', driverResult.marks.length === 1 && driverResult.marks[0].p_step === 'on_the_way', driverResult.marks.slice());
        check(driverResult, 'Driver view credits the person who marked On the way', driverLine === ui.timing || /^(You left|Usted salió|Salió) /.test(driverLine), { visible: driverLine, expected: ui.timing });
        await d.page.screenshot({ path: path.join(__dirname, ui.lang + '-driver-on-way.png'), ...wait });
        await open(r.page);
        await recordPins(riderResult);
        check(riderResult, 'Rider Ride Detail renders both localized needs and the ordinary note', await note(r.page));
        const riderLine = await timeLine(r.page).innerText();
        check(riderResult, 'Rider view names the booked driver', riderLine === ui.timing, { visible: riderLine, expected: ui.timing });
        await d.page.getByRole('button', { name: ui.arrive, exact: true }).tap(wait);
        await timeLine(d.page).waitFor({ state: 'hidden', ...wait });
        await r.page.reload({ waitUntil: 'domcontentloaded', ...wait });
        await visible(quick(r.page));
        check(driverResult, 'Arrived mark removes the driver timing line', driverResult.marks.length === 2 && driverResult.marks[1].p_step === 'arrived' && await timeLine(d.page).count() === 0, driverResult.marks);
        check(riderResult, 'Arrived removes the rider timing line after reload', await timeLine(r.page).count() === 0);
        check(riderResult, 'Normal Maps link encodes the pickup label', (await quick(r.page).locator('a[href*="google.com/maps"]').getAttribute('href')).endsWith('query=Synthetic%20Pickup'));
        check(driverResult, 'No browser errors', driverResult.errors.length === 0, driverResult.errors);
        check(riderResult, 'No browser errors', riderResult.errors.length === 0, riderResult.errors);
      } catch (error) {
        run.error = error.message.split('\n').slice(0, 5).join('\n');
      } finally {
        await Promise.all([d.context.close(), r.context.close()]);
      }
    }
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await fs.writeFile(path.join(__dirname, 'timing.json'), JSON.stringify(report, null, 2) + '\n');
  }
  for (const run of report.cases) {
    console.log(JSON.stringify({ lang: run.lang, error: run.error, checks: run.roles.flatMap(x => x.checks), errors: run.roles.flatMap(x => x.errors) }));
  }
  if (report.cases.some(x => x.error || x.roles.some(role => role.checks.some(x => !x.pass)))) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });

