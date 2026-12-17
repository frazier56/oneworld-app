const {chromium}=require('/home/claude/.npm-global/lib/node_modules/playwright');
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const uid='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c';
const exp=Math.floor(Date.now()/1000)+86400*30;
const jwt=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:uid,aud:'authenticated',role:'authenticated',exp,email:'t@t.test'})+'.sig';
const user={id:uid,aud:'authenticated',role:'authenticated',email:'t@t.test',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
const sess={access_token:jwt,refresh_token:'r',expires_in:86400*30,expires_at:exp,token_type:'bearer',user};

const GSTUB=`(function(){function Map(el,o){el.style.background='linear-gradient(135deg,#cfe3d4,#e9e4d0)';el.setAttribute('data-stub','map')}function DR(){this.setDirections=function(){}}
function DS(){this.route=function(){return Promise.resolve({routes:[{legs:[{distance:{value:12500},duration:{value:1500},duration_in_traffic:{value:1800}}]}]})}}
function Geo(){this.geocode=function(){return Promise.resolve({results:[{address_components:[{short_name:'CO',long_name:'Colombia',types:['country','political']}],geometry:{location:{lat:function(){return 6.2442},lng:function(){return -75.5812}}}}]})}}
function AC(){this.getPlacePredictions=function(){return Promise.resolve({predictions:[]})}}
window.google={maps:{Map:Map,DirectionsRenderer:DR,DirectionsService:DS,Geocoder:Geo,TravelMode:{DRIVING:'DRIVING'},places:{AutocompleteService:AC,AutocompleteSessionToken:function(){}},event:{addListener:function(){}}}};
if(window.__owlGmapsReady)window.__owlGmapsReady();})();`;
exports.open=async function(opts={}){
 const {w=390,h=844,lang='en',dark=false}=opts;
 const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});
 const c=await br.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await c.addInitScript(([s,lang,dark])=>{try{localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',JSON.stringify(s));localStorage.setItem('ow_lang',lang);localStorage.setItem('lang',lang);localStorage.setItem('theme',dark?'dark':'light');localStorage.setItem('ow_theme',dark?'dark':'light');localStorage.setItem('oneworld-theme',dark?'dark':'light');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('oneworld-lang',lang)}catch(e){}},[sess,lang,dark]);
 await c.route(/maps\.googleapis\.com\/maps\/api\/js/,r=>r.fulfill({status:200,contentType:'application/javascript',body:GSTUB}));
 await c.route(/(supabase\.co|auth\.oneworldlabs\.ai)/,r=>{const u=r.request().url();
  if(/auth\/v1\/user/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(user)});
  if(/my_onboarding_status/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{is_required:false,is_complete:true,full_name:'Lee Frazier'}])});
  if(/rpc\/ride_public_drivers/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{driver_id:'22f15c21-2d4d-4d54-bea4-dfe546b22e7e',display_name:'Esneyder',year:2017,make:'Toyota',model:'4Runner',colour:'White'}])});
  if(/rpc\/ride_driver_classes/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{driver_id:'22f15c21-2d4d-4d54-bea4-dfe546b22e7e',confirmed_class:'small_suv',suggested_class:null,is_luxury:false}])});
  if(/rest\/v1\/payment_methods/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:'pm1',brand:'visa',last4:'4242',alias:null,handle:null,method_type:'card',is_primary:true}])});
  if(/rest\/v1\/ride_requests/.test(u)){const row={id:'11111111-1111-1111-1111-111111111111',rider_id:'eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c',pickup:{label:'Parque Lleras'},stops:[],dropoff:{label:'Aeropuerto'},pickup_at:new Date(Date.now()+86400000).toISOString(),note:global.__NOTE||null,price_mode:'quotes',offer_amount:null,currency:'COP',status:'open',booked_driver_id:null,agreed_amount:null,created_at:new Date().toISOString()};const one=/pgrst\.object/.test(r.request().headers()['accept']||'');return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(one?row:[row])})}
  if(global.__RPC&&/rpc\/ride_request_create/.test(u)){global.__RPC(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify('11111111-1111-1111-1111-111111111111')})}
  r.fulfill({status:200,contentType:'application/json',body:'[]'})});
 const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,160)));
 return {br,c,p};
};
