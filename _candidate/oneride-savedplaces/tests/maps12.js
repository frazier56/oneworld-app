(function(){const loc=(a,b)=>({lat:()=>a,lng:()=>b});
const PL={pid1:['El Poblado','Medellin, Colombia',6.2,-75.57],pid2:['Aeropuerto JMC','Rionegro, Colombia',6.17,-75.42],pid3:['Laureles','Medellin, Colombia',6.25,-75.59],pid4:['Envigado Centro','Envigado, Colombia',6.17,-75.58],pid5:['Belen Rosales','Medellin, Colombia',6.23,-75.6]};
const pidOf=q=>{q=String(q||'').toLowerCase();return q.startsWith('aer')?'pid2':q.startsWith('lau')?'pid3':q.startsWith('env')?'pid4':q.startsWith('bel')?'pid5':'pid1'};
const full=id=>PL[id][0]+', '+PL[id][1];
function geo(req,cb){const q=JSON.stringify(req||{}).toLowerCase();let id='pid1';for(const k in PL){if(q.includes('"'+k+'"')||q.includes(PL[k][0].toLowerCase()))id=k}
const p=PL[id];const res=[{formatted_address:full(id),place_id:id,types:['locality','political'],address_components:[{long_name:'Colombia',short_name:'CO',types:['country','political']},{long_name:'Medellin',short_name:'Medellin',types:['locality','political']}],geometry:{location:loc(p[2],p[3])}}];
if(cb){cb(res,'OK');return}return Promise.resolve({results:res})}
window.__geoRel=function(){const q=window.__geoQ||[];window.__geoQ=[];q.forEach(f=>f())};window.google={maps:{LatLng:function(a,b){this.lat=()=>a;this.lng=()=>b},places:{AutocompleteSessionToken:function(){},AutocompleteService:function(){this.getPlacePredictions=function(r,cb){const id=pidOf(r.input);const p=PL[id];const dl=window.__predDelay||0;const f=()=>cb([{place_id:id,description:full(id),types:['locality','political'],structured_formatting:{main_text:p[0],secondary_text:p[1]},terms:[{value:p[0]}],matched_substrings:[]}],'OK');dl?setTimeout(f,dl):f()}}},TravelMode:{DRIVING:'DRIVING'},Geocoder:function(){this.geocode=function(r,cb){const d=window.__geoDelay||0;if(window.__geoHold&&r&&r.location&&cb){(window.__geoQ=window.__geoQ||[]).push(function(){geo(r,cb)});return}if(d&&cb){setTimeout(()=>geo(r,cb),d);return}return geo(r,cb)}},
DirectionsService:function(){this.route=function(rq){const wp=(rq.waypoints||[]).length;const legs=[];for(let i=0;i<=wp;i++)legs.push({distance:{value:6000},duration:{value:600},duration_in_traffic:{value:660}});
(window.__dirLog=window.__dirLog||[]).push({wp:wp,o:(function(x){return x&&typeof x.lat==='function'?[x.lat(),x.lng()]:(x&&typeof x==='object'?[x.lat,x.lng]:x)})(rq.origin),d:(function(x){return x&&typeof x.lat==='function'?[x.lat(),x.lng()]:(x&&typeof x==='object'?[x.lat,x.lng]:x)})(rq.destination)});const m=window.__dirMode||'ok';
if(m==='manual')return new Promise(function(res,rej){(window.__pend=window.__pend||[]).push({wp:wp,legs:legs,res:res,rej:rej})});
if(m==='fail')return Promise.reject(new Error('boom'));
if(m==='zero'){const e=new Error('ZERO_RESULTS');e.code='ZERO_RESULTS';return Promise.reject(e)}
return Promise.resolve({routes:[{legs:legs}]})}},
DirectionsRenderer:function(){this.setDirections=function(){}},Map:function(){}}};if(window.__owlGmapsReady)window.__owlGmapsReady()})();
