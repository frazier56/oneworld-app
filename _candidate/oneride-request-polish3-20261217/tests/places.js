const {open}=require('./lib.js');
(async()=>{
 let fails=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(d?' '+d:''));if(!c)fails++};
 for(const lang of ['en','es']){
 const {br,p}=await open({w:390,h:844,lang,dark:false});
 await p.route(/maps\.googleapis\.com\/maps\/api\/js/,r=>r.fulfill({status:200,contentType:'application/javascript',body:`(function(){window.__q=[];function Map(el){}function DR(){this.setDirections=function(){}}function DS(){this.route=function(){return Promise.resolve({routes:[{legs:[{distance:{value:12500},duration:{value:1500}}]}]})}}
function Geo(){this.geocode=function(){return Promise.resolve({results:[{formatted_address:'Medellín, Colombia',address_components:[{short_name:'CO',long_name:'Colombia',types:['country','political']}],geometry:{location:{lat:function(){return 6.2442},lng:function(){return -75.5812}}}}]})}}
function AC(){this.getPlacePredictions=function(q){window.__q.push(JSON.stringify(q));var t=(q.input||'');return Promise.resolve({predictions:[{place_id:'pid-'+window.__q.length,description:'Resultado '+t,structured_formatting:{main_text:'Resultado '+t,secondary_text:'Medellín'},types:[]}]})}}
function AS(){}
window.google={maps:{Map:Map,DirectionsRenderer:DR,DirectionsService:DS,Geocoder:Geo,TravelMode:{DRIVING:'DRIVING'},places:{AutocompleteService:AC,AutocompleteSessionToken:AS,PlacesService:function(){this.getDetails=function(q,cb){cb({geometry:{location:{lat:function(){return 6.2},lng:function(){return -75.5}}},formatted_address:'x',address_components:[]},'OK')}},PlacesServiceStatus:{OK:'OK'}},event:{addListener:function(){}}}};if(window.__owlGmapsReady)window.__owlGmapsReady();})();`}));
 await p.goto('http://127.0.0.1:8099/rides/request?to=22f15c21-2d4d-4d54-bea4-dfe546b22e7e',{waitUntil:'networkidle'});await p.waitForTimeout(800);
 const addr=p.locator('input[placeholder="Search for an address"],input[placeholder="Buscar dirección"]');
 ok(lang+' address inputs',await addr.count()>=2,String(await addr.count()));
 await addr.nth(0).fill('Parque Lleras');await p.waitForTimeout(1500);
 const opt=p.locator('li,button,[role=option]').filter({hasText:/Resultado Parque Lleras/}).first();
 if(await opt.count())await opt.click();await p.waitForTimeout(1200);
 await addr.nth(1).fill('Chamber of commerce');await p.waitForTimeout(2500);
 const q=await p.evaluate(()=>window.__q);
 ok(lang+' autocomplete queried',q.length>0,String(q.length));
 const joined=q.join(' | ');
 ok(lang+' local-first: CO restriction + Spanish query for Chamber of commerce',/"country":"co"|componentRestrictions[^|]*co/i.test(joined)||/"CO"/i.test(joined),'');
 ok(lang+' Spanish variant sent',/Cámara de Comercio|Camara de Comercio/i.test(joined),joined.slice(-300));
 await br.close();}
 console.log('FAILS',fails);
})();
